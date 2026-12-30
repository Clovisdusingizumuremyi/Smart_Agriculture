"""
Smart Agriculture - AI crop disease detection micro-service.

Modes
-----
1. MODEL mode: if model/model.tflite (+ ai-edge-litert), model/model.onnx (+ onnxruntime) or
   model/model.keras (+ tensorflow) exists together with model/labels.txt, a trained image classifier is
   used (MobileNetV2 trained on PlantVillage, see train_model.py). The .tflite file is the one deployed
   online because its runtime is small enough for a 512 MB server.
2. SIMULATED mode (default): no trained model is available, so a transparent colour-analysis heuristic
   is used for development/demonstration. Every response then carries "simulated": true and the UI shows
   a clear warning. It is NOT a real diagnosis.

Run:  python -m uvicorn main:app --port 8000
"""
import io
import os
from pathlib import Path

import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile
from PIL import Image, UnidentifiedImageError

from disease_info import guidance_for

MODEL_DIR = Path(os.getenv("MODEL_DIR", Path(__file__).parent / "model"))
IMG_SIZE = int(os.getenv("IMG_SIZE", "224"))
MAX_BYTES = 5 * 1024 * 1024

app = FastAPI(title="SmartAgri AI Disease Detection", version="1.0.0")


class Classifier:
    def __init__(self):
        self.backend = None
        self.labels = []
        labels_file = MODEL_DIR / "labels.txt"
        if labels_file.exists():
            self.labels = [l.strip() for l in labels_file.read_text(encoding="utf-8").splitlines() if l.strip()]
        tflite_path, onnx_path, keras_path = MODEL_DIR / "model.tflite", MODEL_DIR / "model.onnx", MODEL_DIR / "model.keras"
        try:
            if tflite_path.exists() and self.labels:
                try:
                    from ai_edge_litert.interpreter import Interpreter  # small runtime (optional dependency)
                except ImportError:
                    import tensorflow as tf  # full TensorFlow also works
                    Interpreter = tf.lite.Interpreter
                self.interpreter = Interpreter(model_path=str(tflite_path))
                self.interpreter.allocate_tensors()
                self.tfl_in = self.interpreter.get_input_details()[0]["index"]
                self.tfl_out = self.interpreter.get_output_details()[0]["index"]
                self.backend, self.name = "tflite", f"TFLite:{tflite_path.name}"
            elif onnx_path.exists() and self.labels:
                import onnxruntime as ort  # optional dependency
                self.session = ort.InferenceSession(str(onnx_path), providers=["CPUExecutionProvider"])
                self.input_name = self.session.get_inputs()[0].name
                self.backend, self.name = "onnx", f"ONNX:{onnx_path.name}"
            elif keras_path.exists() and self.labels:
                import tensorflow as tf  # optional dependency
                self.model = tf.keras.models.load_model(keras_path)
                self.backend, self.name = "keras", f"Keras:{keras_path.name}"
        except Exception as exc:  # fall back to simulated mode, but say why
            print(f"[ai-service] Could not load model ({exc}); using SIMULATED mode")
            self.backend = None
        if self.backend is None:
            self.name = "simulated-colour-heuristic-v1"
        print(f"[ai-service] mode={'MODEL' if self.backend else 'SIMULATED'} model={self.name}")

    @property
    def simulated(self):
        return self.backend is None

    def predict(self, img: Image.Image):
        if self.simulated:
            return simulate(img)
        x = np.asarray(img.resize((IMG_SIZE, IMG_SIZE)), dtype=np.float32)[None, ...]
        # The training script bakes MobileNetV2 preprocessing into the model, so raw 0-255 pixels go in.
        if self.backend == "tflite":
            self.interpreter.set_tensor(self.tfl_in, x)
            self.interpreter.invoke()
            probs = self.interpreter.get_tensor(self.tfl_out)[0]
        elif self.backend == "onnx":
            probs = self.session.run(None, {self.input_name: x})[0][0]
        else:
            probs = self.model.predict(x, verbose=0)[0]
        probs = np.asarray(probs, dtype=np.float64)
        if probs.min() < 0 or abs(probs.sum() - 1) > 1e-3:  # logits -> softmax
            e = np.exp(probs - probs.max())
            probs = e / e.sum()
        idx = int(np.argmax(probs))
        top = np.argsort(probs)[::-1][:3]
        return self.labels[idx], float(probs[idx]), [{"class": self.labels[i], "confidence": round(float(probs[i]), 4)} for i in top]


def simulate(img: Image.Image):
    """Transparent heuristic based on leaf colour proportions. For demonstrations only."""
    arr = np.asarray(img.resize((128, 128)), dtype=np.float32) / 255.0
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    vivid = (arr.max(axis=2) - arr.min(axis=2)) > 0.12            # ignore grey/white background
    total = max(int(vivid.sum()), 1)
    green = ((g > r * 1.05) & (g > b) & vivid).sum() / total
    yellow = ((r > 0.45) & (g > 0.4) & (b < 0.35) & (np.abs(r - g) < 0.18) & vivid).sum() / total
    brown = ((r > g * 1.1) & (g > b) & (r < 0.75) & vivid).sum() / total
    dark = ((arr.max(axis=2) < 0.22)).sum() / arr[..., 0].size

    # Lesions matter more than their area: a few % of brown tissue already indicates a problem.
    scores = {
        "Healthy leaf": green - 8 * brown - 5 * yellow,
        "Possible leaf blight (brown lesions)": 10 * brown * (1.0 if brown > 0.08 else 0.6) + dark,
        "Possible leaf spot": 10 * brown * (1.0 if brown <= 0.08 else 0.6) + dark * 1.5,
        "Possible nutrient deficiency / yellowing": 8 * yellow,
    }
    label = max(scores, key=scores.get)
    vals = np.array(list(scores.values()))
    e = np.exp((vals - vals.max()) * 4)
    probs = e / e.sum()
    conf = float(min(0.85, max(probs)))  # capped: a heuristic must never look certain
    top = sorted(zip(scores.keys(), probs), key=lambda t: -t[1])[:3]
    return label, conf, [{"class": c, "confidence": round(float(p), 4)} for c, p in top]


clf = Classifier()


@app.get("/health")
def health():
    return {"status": "UP", "mode": "SIMULATED" if clf.simulated else "MODEL", "model": clf.name, "classes": len(clf.labels)}


@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    data = await file.read()
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "Image larger than 5 MB")
    try:
        img = Image.open(io.BytesIO(data)).convert("RGB")
    except (UnidentifiedImageError, OSError):
        raise HTTPException(400, "File is not a valid image")
    label, confidence, top = clf.predict(img)
    readable = label.replace("___", " - ").replace("_", " ").strip()
    return {
        "predicted_class": readable,
        "confidence": round(confidence, 4),
        "top_predictions": top,
        "guidance": guidance_for(label) + ("\n\n[Simulated result - no trained model installed.]" if clf.simulated else ""),
        "model": clf.name,
        "simulated": clf.simulated,
    }
