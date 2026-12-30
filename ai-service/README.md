# AI Disease Detection Service (FastAPI)

```bash
cd ai-service
py -m venv .venv            # Windows  (python3 -m venv .venv on Linux/macOS)
.venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn main:app --port 8000
```
Check: http://localhost:8000/health  → `"mode": "SIMULATED"` or `"MODEL"`.

## Modes
| Mode | When | Meaning |
|---|---|---|
| **SIMULATED** (default) | no file in `model/` | Colour-proportion heuristic (green / yellow / brown pixels). For demos only; every result is flagged `simulated: true` and shown with a warning in the UI. |
| **MODEL** | `model/labels.txt` + `model/model.tflite` (ai-edge-litert or TensorFlow), `model/model.onnx` (onnxruntime) or `model/model.keras` (TensorFlow) | Real CNN classifier. |

## Trained model (included)
`model/model.tflite` + `model/labels.txt`: MobileNetV2 (transfer learning) trained on the PlantVillage colour images
(54,305 photos, 38 classes, 14 crops, [Hugging Face copy](https://huggingface.co/datasets/mohanty/PlantVillage), CC BY-SA 3.0).
- Validation accuracy **96.4 %** on 10,861 held-out photos (5 frozen + 2 fine-tuning epochs, 114 min on a 16-core CPU).
- Per-class results are in `model/metrics.json`. Weakest classes: Tomato early blight (74 %), Maize northern leaf blight (82 %),
  Tomato spider mites (84 %).
- Crops covered: apple, blueberry, cherry, maize, grape, orange, peach, bell pepper, potato, raspberry, soybean, squash,
  strawberry, tomato. **Beans are not in PlantVillage**, so bean diseases cannot be recognised.
- The model always answers with one of its 38 classes: use a close-up photo of a single leaf. A photo of a whole field or
  of something else still gets a (meaningless) answer.

## Online deployment
`Dockerfile` + `requirements-deploy.txt` run the TFLite model with the small `ai-edge-litert` runtime (fits the 512 MB Render
free plan). The service is the second entry in `render.yaml`; set `AI_SERVICE_URL` on the main service to its public URL.

## Getting a real model
1. Download the PlantVillage dataset (public, 38 classes).
2. `pip install tensorflow` (Python 3.10-3.12) then `python train_model.py --data <path-to-color-folder> --epochs 5`
   (Google Colab with a free GPU takes ~20-40 min; typical validation accuracy 0.93–0.97 on PlantVillage).
3. Restart the service – it switches to MODEL mode automatically.

**Limitation to state in the report:** PlantVillage images are taken on plain backgrounds; accuracy on real field
photos is lower. Results are decision support only and never replace an agricultural officer.
