
import tensorflow as tf
from pathlib import Path
from typing import Dict, Tuple
from .preprocessing import IMG_SIZE, get_augmentation_layer

Model = tf.keras.Model

DEFAULT_MODEL_PATH = Path("models/model_v1.keras")


def build_model(num_classes: int) -> Model:
    """
    Builds a transfer learning model using MobileNetV2 as backbone.
    """
    base_model = tf.keras.applications.MobileNetV2(
        input_shape=IMG_SIZE + (3,),
        include_top=False,
        weights="imagenet",
    )
    base_model.trainable = False  # fine-tune later during retraining

    inputs = tf.keras.Input(shape=IMG_SIZE + (3,))
    x = get_augmentation_layer()(inputs)
    x = tf.keras.applications.mobilenet_v2.preprocess_input(x)
    x = base_model(x, training=False)
    x = tf.keras.layers.GlobalAveragePooling2D()(x)
    x = tf.keras.layers.Dropout(0.2)(x)
    outputs = tf.keras.layers.Dense(num_classes, activation="softmax")(x)

    model = tf.keras.Model(inputs, outputs, name="xray_classifier")

    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-4),
        loss="sparse_categorical_crossentropy",
        metrics=[
            "accuracy",
            tf.keras.metrics.Precision(name="precision"),
            tf.keras.metrics.Recall(name="recall"),
        ],
    )
    return model


def train_model(
    model: Model,
    train_ds,
    val_ds,
    epochs: int = 10,
) -> Tuple[Model, Dict]:
    """
    Trains the model and returns trained model and history.history dict.
    """
    callbacks = [
        tf.keras.callbacks.EarlyStopping(
            monitor="val_loss", patience=3, restore_best_weights=True
        )
    ]

    history = model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=epochs,
        callbacks=callbacks,
    )
    return model, history.history


def evaluate_model(model: Model, test_ds) -> Dict:
    """
    Evaluates the model on test dataset and returns metrics dict.
    """
    results = model.evaluate(test_ds, return_dict=True)
    return results


def save_model(model: Model, path: str = str(DEFAULT_MODEL_PATH)) -> None:
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    model.save(path)


def load_model(path: str = str(DEFAULT_MODEL_PATH)) -> Model:
    model = tf.keras.models.load_model(path)
    return model


def retrain_model(
    existing_model_path: str,
    new_data_dir: str,
    epochs: int = 5,
) -> Tuple[Model, Dict]:
    """
    Retrains an existing model on new data placed in new_data_dir.

    Folder structure of new_data_dir should be same as train_dir:
        new_data_dir/
            CLASS_1/
            CLASS_2/
            ...
    """
    from tensorflow.keras.preprocessing import image_dataset_from_directory
    from .preprocessing import BATCH_SIZE, IMG_SIZE, AUTOTUNE

    model = load_model(existing_model_path)

    new_ds = image_dataset_from_directory(
        new_data_dir,
        image_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
    ).prefetch(AUTOTUNE)

    history = model.fit(new_ds, epochs=epochs)
    # Save as new version
    new_path = Path(existing_model_path).with_name(
        Path(existing_model_path).stem + "_retrained.keras"
    )
    save_model(model, str(new_path))
    return model, history.history
