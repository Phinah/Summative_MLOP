
from fastapi import FastAPI, UploadFile, File, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
import shutil
import uvicorn
import json
import time
from typing import List, Dict, Optional
from datetime import datetime

from .preprocessing import create_datasets
from .model import build_model, train_model, evaluate_model, save_model, retrain_model
from .prediction import predict_single
# from workers import WorkerEntrypoint, Response

# class Default(WorkerEntrypoint):
#     async def fetch(self, request):
#         return Response("Hello World!")

app = FastAPI(title="Medical Image Classifier API")

# basic CORS so Streamlit/React can talk to API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# Global in-memory metadata
CLASS_NAMES: List[str] = []
LATEST_METRICS = {}
MODEL_PATH = "models/model_v1.keras"
METRICS_FILE = "models/metrics.json"
START_TIME = time.time()
UPTIME_START = datetime.now().isoformat()

# Create models directory if it doesn't exist
Path("models").mkdir(exist_ok=True)


def load_metrics():
    """Load metrics from disk if available"""
    global LATEST_METRICS
    if Path(METRICS_FILE).exists():
        try:
            with open(METRICS_FILE, 'r') as f:
                LATEST_METRICS = json.load(f)
        except Exception:
            LATEST_METRICS = {}


def save_metrics(metrics: Dict):
    """Save metrics to disk"""
    global LATEST_METRICS
    LATEST_METRICS = metrics
    try:
        with open(METRICS_FILE, 'w') as f:
            json.dump(metrics, f, indent=2)
    except Exception as e:
        print(f"Warning: Could not save metrics: {e}")


@app.on_event("startup")
def startup_event():
    global CLASS_NAMES, LATEST_METRICS
    # Try to infer class names from train directory
    train_dir = Path("data/train")
    if train_dir.exists():
        CLASS_NAMES = sorted([p.name for p in train_dir.iterdir() if p.is_dir()])
    # Load metrics from disk if available
    load_metrics()


@app.get("/health")
def health():
    """Health check endpoint"""
    return {"status": "ok", "message": "API is running"}


@app.get("/uptime")
def uptime():
    """Get API uptime information"""
    uptime_seconds = time.time() - START_TIME
    hours = int(uptime_seconds // 3600)
    minutes = int((uptime_seconds % 3600) // 60)
    seconds = int(uptime_seconds % 60)
    
    return {
        "status": "running",
        "uptime_seconds": int(uptime_seconds),
        "uptime_formatted": f"{hours}h {minutes}m {seconds}s",
        "start_time": UPTIME_START,
        "current_time": datetime.now().isoformat()
    }


@app.get("/classes")
def get_classes():
    return {"classes": CLASS_NAMES}


@app.post("/train")
def train_endpoint(epochs: int = 10):
    """
    Train a new model from scratch on data/train.
    """
    global CLASS_NAMES, LATEST_METRICS

    train_ds, val_ds, test_ds, class_names = create_datasets()
    CLASS_NAMES = class_names

    model = build_model(num_classes=len(class_names))
    model, history = train_model(model, train_ds, val_ds, epochs=epochs)
    metrics = evaluate_model(model, test_ds)

    save_model(model, MODEL_PATH)
    save_metrics(metrics)

    return {
        "message": "Training complete",
        "metrics": metrics,
        "history_keys": list(history.keys()),
        "class_names": class_names,
    }


@app.get("/metrics")
def metrics():
    if not LATEST_METRICS:
        raise HTTPException(status_code=404, detail="No metrics available yet")
    return LATEST_METRICS


@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    """
    Predict class from a single uploaded image.
    """
    if file.content_type not in ["image/jpeg", "image/png"]:
        raise HTTPException(status_code=400, detail="File must be an image")

    file_bytes = await file.read()
    result = predict_single(
        file_bytes=file_bytes,
        model_path=MODEL_PATH,
        class_names=CLASS_NAMES,
    )
    return result


@app.post("/upload-training-data")
async def upload_training_data(
    files: List[UploadFile] = File(...),
    class_name: Optional[str] = Query(None, description="Class name for the uploaded images")
):
    """
    Upload bulk training data to data/new_data/CLASS_NAME/...
    If class_name is provided, images are organized by class.
    Otherwise, images go to data/new_data/extra/
    """
    if class_name:
        # Organize by class
        upload_dir = Path(f"data/new_data/{class_name}")
        upload_dir.mkdir(parents=True, exist_ok=True)
    else:
        # Put in extra folder
        upload_dir = Path("data/new_data/extra")
        upload_dir.mkdir(parents=True, exist_ok=True)

    uploaded_files = []
    for f in files:
        dest = upload_dir / f.filename
        with dest.open("wb") as buffer:
            shutil.copyfileobj(f.file, buffer)
        uploaded_files.append(f.filename)

    return {
        "message": f"Uploaded {len(files)} files to {str(upload_dir)}",
        "uploaded_files": uploaded_files,
        "class_name": class_name or "extra",
        "destination": str(upload_dir)
    }


@app.post("/retrain")
def retrain_endpoint(epochs: int = 3):
    """
    Retrain existing model using new data in data/new_data/.
    """
    new_data_dir = "data/new_data"
    new_data_path = Path(new_data_dir)
    if not new_data_path.exists():
        raise HTTPException(status_code=400, detail="No new_data directory found")
    
    # Check if there are any subdirectories with images
    has_data = False
    for subdir in new_data_path.iterdir():
        if subdir.is_dir():
            images = list(subdir.glob("*.jpeg")) + list(subdir.glob("*.jpg")) + list(subdir.glob("*.png"))
            if images:
                has_data = True
                break
    
    if not has_data:
        raise HTTPException(status_code=400, detail="No training data found in data/new_data/")

    try:
        model, history = retrain_model(
            existing_model_path=MODEL_PATH,
            new_data_dir=new_data_dir,
            epochs=epochs,
        )
        
        # Evaluate on test set after retraining
        train_ds, val_ds, test_ds, class_names = create_datasets()
        metrics = evaluate_model(model, test_ds)
        save_metrics(metrics)
        
        return {
            "message": "Retraining complete",
            "history_keys": list(history.keys()),
            "metrics": metrics
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Retraining failed: {str(e)}")


@app.get("/visualizations")
def get_visualization_data():
    """
    Get data for visualizations including class distribution, 
    dataset statistics, and training history if available.
    """
    train_dir = Path("data/train")
    test_dir = Path("data/test")
    
    # Class distribution
    class_distribution = {}
    total_train = 0
    total_test = 0
    
    if train_dir.exists():
        for class_name in CLASS_NAMES:
            train_count = len(list((train_dir / class_name).glob("*.jpeg")))
            test_count = len(list((test_dir / class_name).glob("*.jpeg"))) if test_dir.exists() else 0
            class_distribution[class_name] = {
                "train": train_count,
                "test": test_count,
                "total": train_count + test_count
            }
            total_train += train_count
            total_test += test_count
    
    # Dataset statistics
    dataset_stats = {
        "total_train": total_train,
        "total_test": total_test,
        "total_images": total_train + total_test,
        "num_classes": len(CLASS_NAMES),
        "classes": CLASS_NAMES
    }
    
    # Training history (if available from metrics)
    training_history = {}
    if LATEST_METRICS:
        training_history = {
            "latest_metrics": LATEST_METRICS,
            "has_history": True
        }
    else:
        training_history = {
            "has_history": False,
            "message": "No training history available. Train the model first."
        }
    
    return {
        "class_distribution": class_distribution,
        "dataset_stats": dataset_stats,
        "training_history": training_history,
        "model_path": MODEL_PATH,
        "model_exists": Path(MODEL_PATH).exists()
    }


if __name__ == "__main__":
    uvicorn.run("src.api_app:app", host="0.0.0.0", port=8000, reload=True)
