"""
Train a crop-disease classifier with transfer learning (MobileNetV2) - run on a PC with
TensorFlow or on Google Colab (free GPU recommended).

Dataset: PlantVillage (public, ~54k leaf images, 38 classes), e.g.
  https://www.kaggle.com/datasets/abdallahalidev/plantvillage-dataset  (use the "color" folder)
Arrange it as  DATA_DIR/<class_name>/<image>.jpg

Usage:
  pip install tensorflow
  python train_model.py --data DATA_DIR --epochs 8
Outputs model/model.keras and model/labels.txt -> restart the AI service to switch to MODEL mode.
(Optional) convert to ONNX for a lighter runtime:  pip install tf2onnx && python -m tf2onnx.convert --keras model/model.keras --output model/model.onnx
"""
import argparse
from pathlib import Path

import tensorflow as tf

p = argparse.ArgumentParser()
p.add_argument("--data", required=True)
p.add_argument("--epochs", type=int, default=8)
p.add_argument("--img", type=int, default=224)
p.add_argument("--batch", type=int, default=32)
a = p.parse_args()

train = tf.keras.utils.image_dataset_from_directory(a.data, validation_split=0.2, subset="training", seed=42,
                                                    image_size=(a.img, a.img), batch_size=a.batch)
val = tf.keras.utils.image_dataset_from_directory(a.data, validation_split=0.2, subset="validation", seed=42,
                                                  image_size=(a.img, a.img), batch_size=a.batch)
labels = train.class_names
train, val = train.prefetch(tf.data.AUTOTUNE), val.prefetch(tf.data.AUTOTUNE)

base = tf.keras.applications.MobileNetV2(input_shape=(a.img, a.img, 3), include_top=False, weights="imagenet")
base.trainable = False
inputs = tf.keras.Input((a.img, a.img, 3))
x = tf.keras.layers.RandomFlip("horizontal")(inputs)
x = tf.keras.layers.RandomRotation(0.1)(x)
x = tf.keras.applications.mobilenet_v2.preprocess_input(x)   # preprocessing is part of the model
x = base(x, training=False)
x = tf.keras.layers.GlobalAveragePooling2D()(x)
x = tf.keras.layers.Dropout(0.2)(x)
outputs = tf.keras.layers.Dense(len(labels), activation="softmax")(x)
model = tf.keras.Model(inputs, outputs)
model.compile(optimizer="adam", loss="sparse_categorical_crossentropy", metrics=["accuracy"])
model.fit(train, validation_data=val, epochs=a.epochs)

# short fine-tuning of the top layers
base.trainable = True
for layer in base.layers[:-30]:
    layer.trainable = False
model.compile(optimizer=tf.keras.optimizers.Adam(1e-5), loss="sparse_categorical_crossentropy", metrics=["accuracy"])
model.fit(train, validation_data=val, epochs=2)

out = Path(__file__).parent / "model"
out.mkdir(exist_ok=True)
model.save(out / "model.keras")
(out / "labels.txt").write_text("\n".join(labels), encoding="utf-8")
loss, acc = model.evaluate(val)
print(f"Saved model with validation accuracy {acc:.3f} -> {out}")
