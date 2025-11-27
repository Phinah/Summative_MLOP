
import io
from typing import Dict, List

import numpy as np
import tensorflow as tf
from PIL import Image
from .preprocessing import IMG_SIZE
from .model import load_model

_model = None
_class_names: List[str] = []


def load_model_and_classes(
    model_path: str = "models/model_v1.keras",
    class_names: List[str] = None,
):
    global _model, _class_names
    if _model is None:
        _model = load_model(model_path)
    if class_names is not None:
        _class_names = class_names
    return _model, _class_names


def preprocess_image_bytes(file_bytes: bytes) -> np.ndarray:
    image = Image.open(io.BytesIO(file_bytes)).convert("RGB")
    image = image.resize(IMG_SIZE)
    img_array = np.array(image) / 255.0
    img_array = np.expand_dims(img_array, axis=0)  # (1, H, W, 3)
    return img_array


def predict_single(
    file_bytes: bytes,
    model_path: str = "models/model_v1.keras",
    class_names: List[str] = None,
) -> Dict:
    model, model_classes = load_model_and_classes(model_path, class_names)

    x = preprocess_image_bytes(file_bytes)
    preds = model.predict(x)
    probs = preds[0]
    pred_idx = int(np.argmax(probs))
    pred_class = model_classes[pred_idx] if model_classes else str(pred_idx)
    confidence = float(probs[pred_idx])

    return {
        "predicted_class": pred_class,
        "confidence": confidence,
        "probabilities": {
            (model_classes[i] if model_classes else str(i)): float(p)
            for i, p in enumerate(probs)
        },
    }
