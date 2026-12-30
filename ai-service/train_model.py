"""
Train a crop-disease classifier with transfer learning (MobileNetV2).

Dataset: PlantVillage (public, ~54k leaf images, 38 classes, 14 crops). Used here: the "color" images from
  https://huggingface.co/datasets/mohanty/PlantVillage  (data.zip, licence CC BY-SA 3.0)
Arrange it as  DATA_DIR/<class_name>/<image>.jpg   e.g.  DATA_DIR/Tomato___Late_blight/xxx.jpg

Usage (Python 3.10-3.12, TensorFlow 2.x):
  pip install tensorflow
  python train_model.py --data DATA_DIR --epochs 5
  python train_model.py --data DATA_DIR --crops "Corn,Potato,Tomato,Pepper"   # only some crops

Outputs in model/:
  model.keras    full Keras model (needs TensorFlow to run)
  model.tflite   same model for the small TFLite runtime (deployed online)
  labels.txt     class names, one per line, in output order
  metrics.json   validation accuracy (overall and per class) for the project report
Restart the AI service afterwards: it switches from SIMULATED to MODEL mode automatically.
"""
import argparse
import json
import time
from pathlib import Path

import numpy as np
import tensorflow as tf

p = argparse.ArgumentParser()
p.add_argument("--data", required=True)
p.add_argument("--epochs", type=int, default=5, help="epochs with the MobileNetV2 base frozen")
p.add_argument("--finetune", type=int, default=2, help="extra epochs fine-tuning the top layers")
p.add_argument("--img", type=int, default=224)
p.add_argument("--batch", type=int, default=32)
p.add_argument("--crops", default="", help="comma-separated crop prefixes to keep, e.g. 'Corn,Potato,Tomato'")
a = p.parse_args()

data_dir = Path(a.data)
classes = sorted(d.name for d in data_dir.iterdir() if d.is_dir())
if a.crops:
    keep = [c.strip().lower() for c in a.crops.split(",") if c.strip()]
    classes = [c for c in classes if any(c.lower().startswith(k) for k in keep)]
if not classes:
    raise SystemExit(f"No class folders found in {data_dir}")
print(f"{len(classes)} classes:", ", ".join(classes))

common = dict(validation_split=0.2, seed=42, image_size=(a.img, a.img), batch_size=a.batch, class_names=classes)
train = tf.keras.utils.image_dataset_from_directory(data_dir, subset="training", **common)
val = tf.keras.utils.image_dataset_from_directory(data_dir, subset="validation", **common)
labels = train.class_names
train, val = train.prefetch(tf.data.AUTOTUNE), val.prefetch(tf.data.AUTOTUNE)

base = tf.keras.applications.MobileNetV2(input_shape=(a.img, a.img, 3), include_top=False, weights="imagenet")
base.trainable = False
inputs = tf.keras.Input((a.img, a.img, 3))
x = tf.keras.layers.RandomFlip("horizontal")(inputs)
x = tf.keras.layers.RandomRotation(0.1)(x)
x = tf.keras.applications.mobilenet_v2.preprocess_input(x)   # preprocessing is part of the model: raw 0-255 pixels go in
x = base(x, training=False)
x = tf.keras.layers.GlobalAveragePooling2D()(x)
x = tf.keras.layers.Dropout(0.2)(x)
outputs = tf.keras.layers.Dense(len(labels), activation="softmax")(x)
model = tf.keras.Model(inputs, outputs)

started = time.time()
model.compile(optimizer="adam", loss="sparse_categorical_crossentropy", metrics=["accuracy"])
model.fit(train, validation_data=val, epochs=a.epochs)

if a.finetune > 0:  # short fine-tuning of the top layers
    base.trainable = True
    for layer in base.layers[:-30]:
        layer.trainable = False
    model.compile(optimizer=tf.keras.optimizers.Adam(1e-5), loss="sparse_categorical_crossentropy", metrics=["accuracy"])
    model.fit(train, validation_data=val, epochs=a.finetune)

out = Path(__file__).parent / "model"
out.mkdir(exist_ok=True)
model.save(out / "model.keras")
(out / "labels.txt").write_text("\n".join(labels), encoding="utf-8")

converter = tf.lite.TFLiteConverter.from_keras_model(model)
(out / "model.tflite").write_bytes(converter.convert())

# Evaluation on the validation images (never used for training)
y_true, y_pred = [], []
for xb, yb in val:
    y_pred.extend(np.argmax(model.predict(xb, verbose=0), axis=1))
    y_true.extend(yb.numpy())
y_true, y_pred = np.array(y_true), np.array(y_pred)
per_class = {labels[i]: {"images": int((y_true == i).sum()),
                         "accuracy": round(float((y_pred[y_true == i] == i).mean()), 4) if (y_true == i).any() else None}
             for i in range(len(labels))}
metrics = {
    "dataset": "PlantVillage (color), https://huggingface.co/datasets/mohanty/PlantVillage",
    "model": "MobileNetV2 transfer learning", "image_size": a.img,
    "epochs_frozen": a.epochs, "epochs_finetune": a.finetune,
    "classes": len(labels), "validation_images": int(len(y_true)),
    "validation_accuracy": round(float((y_true == y_pred).mean()), 4),
    "training_minutes": round((time.time() - started) / 60, 1),
    "per_class": per_class,
    "note": "Validation images come from the same lab-style dataset; accuracy on real field photos is lower.",
}
(out / "metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
print(f"Saved model with validation accuracy {metrics['validation_accuracy']:.3f} -> {out}")
