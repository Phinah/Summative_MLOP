# Medical Image Classification ML Pipeline

## Project Description

This project extends the original no-show prediction use case by adding a medical imaging classifier. In the original project, we predicted whether patients would miss their appointments using tabular EHR features (age, SMS reminders, etc.).

In this extension, we add a medical imaging classifier that helps clinicians:

- Detect abnormal chest X-rays (PNEUMONIA vs NORMAL)
- Flag high-risk patients
- Prioritize them in the appointment scheduling system

Combining no-show prediction (tabular) with imaging risk classification (images) makes the pipeline more realistic and clinically relevant. The goal is to create a deployable ML pipeline with retraining, monitoring, and load testing capabilities.

## Data Description

**Dataset Type:** Medical Images (Chest X-rays)  
**Classes:**

- NORMAL: Normal chest X-ray images
- PNEUMONIA: Chest X-ray images showing signs of pneumonia

**Dataset Size:**

- Train: ~5,200 images (NORMAL: ~1,300, PNEUMONIA: ~3,900)
- Test: ~624 images (NORMAL: ~234, PNEUMONIA: ~390)
- Validation: ~16 images (8 per class)

**Source:** Chest X-Ray Images (Pneumonia) dataset  
**Folder Structure:**

```
data/
├── train/
│   ├── NORMAL/
│   └── PNEUMONIA/
├── test/
│   ├── NORMAL/
│   └── PNEUMONIA/
└── val/
    ├── NORMAL/
    └── PNEUMONIA/
```

## Architecture Overview

```
Data (Chest X-rays)
    ↓
Data Preprocessing (Resize, Augmentation, Batching)
    ↓
Model Creation (MobileNetV2 Transfer Learning)
    ↓
Model Training (with Early Stopping, Checkpointing)
    ↓
Model Evaluation (Accuracy, Precision, Recall, F1, ROC, Confusion Matrix)
    ↓
FastAPI Backend (REST API)
    ↓
React Frontend (UI with Visualizations)
    ↓
Model Retraining (Trigger-based with new data)
```

### Components:

1. **Jupyter Notebook**: Complete ML pipeline from data loading to evaluation
2. **Backend API (FastAPI)**: RESTful API for predictions, training, and retraining
3. **Frontend (React)**: User interface with visualizations, monitoring, and controls
4. **Docker**: Containerization for deployment
5. **Locust**: Load testing and performance evaluation

## Repository Structure

```
Summative_MLOP/
│
├── README.md
│
├── notebook/
│   └── chest_xray_classification.ipynb
│
├── src/
│   ├── __init__.py
│   ├── preprocessing.py
│   ├── model.py
│   ├── prediction.py
│   └── api_app.py
│
├── frontend/
│   ├── package.json
│   ├── vite.config.js
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   └── components/
│   │       ├── Navbar.jsx
│   │       ├── Dashboard.jsx
│   │       ├── UptimeMonitor.jsx
│   │       ├── Visualizations.jsx
│   │       ├── Predict.jsx
│   │       └── UploadRetrain.jsx
│   └── ...
│
├── data/
│   ├── train/
│   │   ├── NORMAL/
│   │   └── PNEUMONIA/
│   └── test/
│       ├── NORMAL/
│       └── PNEUMONIA/
│
├── models/
│   ├── model_v1.keras (or .h5 for legacy)
│   └── metrics.json
│
├── requirements.txt
├── Dockerfile
├── locustfile.py
└── .gitignore
```

## Setup Instructions

### Prerequisites

- Python 3.8+
- Node.js 16+ and pnpm (or npm)
- Docker (optional, for containerized deployment)

### 1. Clone the Repository

```bash
git clone <repository-url>
cd Summative_MLOP
```

### 2. Backend Setup

```bash
# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On Linux/Mac:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies (using pnpm as specified)
pnpm install

# Or using npm if pnpm is not available
npm install
```

### 4. Prepare Data

Ensure your dataset is organized in the `data/` directory with the structure shown above. The dataset should contain chest X-ray images in JPEG format.

## How to Run

### Run Jupyter Notebook

```bash
# Activate virtual environment first
jupyter notebook notebook/chest_xray_classification.ipynb
```

The notebook contains:

- Data acquisition and exploration
- Data preprocessing
- Model creation and training
- Comprehensive evaluation (all metrics)
- Prediction functions

### Run FastAPI Backend

```bash
# From project root
uvicorn src.api_app:app --host 0.0.0.0 --port 8000 --reload
```

Or using Python:

```bash
python -m src.api_app
```

The API will be available at `http://localhost:8000`

API Documentation (Swagger UI): `http://localhost:8000/docs`

### Run React Frontend

```bash
cd frontend

# Development mode
pnpm dev
# Or: npm run dev

# The frontend will be available at http://localhost:3000
```

### Run with Docker

```bash
# Build Docker image
docker build -t ml-pipeline-api .

# Run container
docker run -p 8000:8000 -v $(pwd)/data:/app/data -v $(pwd)/models:/app/models ml-pipeline-api
```

For multiple containers (load testing):

```bash
docker-compose up --scale api=3  # Run 3 API containers
```

### Run Locust Load Testing

```bash
# Make sure you have a sample image in the project root
# Or the locustfile will try to find one in data/test/

# Start Locust
locust -f locustfile.py --host=http://localhost:8000

# Open http://localhost:8089 in your browser
# Configure number of users and spawn rate
# Start the test and monitor results
```

## Usage

### API Endpoints

#### Health Check

```bash
GET /health
```

#### Get Uptime

```bash
GET /uptime
```

#### Get Classes

```bash
GET /classes
```

#### Get Metrics

```bash
GET /metrics
```

#### Predict from Image

```bash
POST /predict
Content-Type: multipart/form-data
Body: file (image file)
```

Example using curl:

```bash
curl -X POST "http://localhost:8000/predict" \
  -H "accept: application/json" \
  -H "Content-Type: multipart/form-data" \
  -F "file=@path/to/image.jpeg"
```

#### Upload Training Data

```bash
POST /upload-training-data?class_name=NORMAL
Content-Type: multipart/form-data
Body: files (multiple image files)
```

Example:

```bash
curl -X POST "http://localhost:8000/upload-training-data?class_name=NORMAL" \
  -F "files=@image1.jpeg" \
  -F "files=@image2.jpeg"
```

#### Retrain Model

```bash
POST /retrain?epochs=3
```

#### Train New Model

```bash
POST /train?epochs=10
```

#### Get Visualization Data

```bash
GET /visualizations
```

### Frontend Features

1. **Model Status & Metrics Tab**

   - Real-time API health monitoring
   - Uptime tracking
   - Latest model metrics display

2. **Data Visualizations Tab**

   - Class distribution charts (bar and pie)
   - Dataset statistics
   - Model performance metrics
   - Feature interpretations (3+ visualizations)

3. **Predict from Image Tab**

   - Single image upload
   - Real-time prediction
   - Confidence scores and probability distribution

4. **Upload & Retrain Tab**
   - Bulk image upload with class selection
   - Retraining trigger with configurable epochs
   - Retraining status and results

## ML Pipeline Details

### Model Architecture

- **Base Model**: MobileNetV2 (pre-trained on ImageNet)
- **Custom Head**: GlobalAveragePooling2D + Dropout(0.2) + Dense(num_classes, softmax)
- **Input Size**: 224x224x3
- **Augmentation**: RandomFlip, RandomRotation, RandomZoom, RandomBrightness

### Training

- **Optimizer**: Adam (learning_rate=1e-4)
- **Loss**: Sparse Categorical Crossentropy
- **Metrics**: Accuracy, Precision, Recall
- **Callbacks**: EarlyStopping, ModelCheckpoint, ReduceLROnPlateau

### Evaluation Metrics

- Accuracy
- Precision (per-class and weighted)
- Recall (per-class and weighted)
- F1-Score (per-class and weighted)
- Confusion Matrix
- ROC Curves and AUC
- Classification Report

### Retraining

- Loads existing model
- Trains on new data in `data/new_data/` directory
- Supports class-based folder structure
- Saves retrained model with versioning
- Evaluates on test set after retraining

## Deployment

### Cloud Platform Deployment

This project is designed to work with any Docker-compatible cloud platform:

1. **Build Docker image**
2. **Push to container registry**
3. **Deploy to platform** (AWS ECS, Google Cloud Run, Azure Container Instances, etc.)

Example for generic Docker deployment:

```bash
docker build -t ml-pipeline:latest .
docker tag ml-pipeline:latest your-registry/ml-pipeline:latest
docker push your-registry/ml-pipeline:latest
```

### Environment Variables

Create `.env` file for frontend:

```
VITE_API_URL=http://your-api-url:8000
```

## Video Demo

[YouTube Link - To be added]

The demo shows:

- UI overview and navigation
- Prediction flow (upload image → get prediction)
- Retraining flow (upload data → trigger retraining → view results)
- Metrics & monitoring dashboard
- Data visualizations

## Deployed URL

[Deployed URL - To be added]

## Results from Locust Load Testing

[Results Summary - To be added]

### Test Scenarios

1. **Single Container**: Baseline performance
2. **Multiple Containers**: Scalability testing
3. **High Load**: Stress testing

### Metrics Recorded

- Response time (p50, p95, p99)
- Requests per second
- Failure rate
- Latency distribution

[Link to detailed results and screenshots - To be added]

## Features Implemented

✅ Model prediction - Single image prediction with confidence scores  
✅ Visualizations - 3+ feature interpretations (class distribution, dataset statistics, performance metrics)  
✅ Upload Data - Bulk upload with class-based organization  
✅ Trigger Retraining - One-click retraining with status updates  
✅ Model Uptime Monitoring - Real-time tracking and display  
✅ API Endpoints - Complete REST API with error handling  
✅ Load Testing - Locust integration for performance testing  
✅ Docker Support - Containerized deployment ready

## Technologies Used

- **Backend**: Python, FastAPI, TensorFlow/Keras
- **Frontend**: React, Vite, TailwindCSS, Recharts
- **ML**: MobileNetV2, Transfer Learning
- **Testing**: Locust
- **Deployment**: Docker

## License

[Add your license here]

## Contributors

[Add contributors here]

## Acknowledgments

- Chest X-Ray Images (Pneumonia) dataset
- TensorFlow/Keras for deep learning framework
- FastAPI for API framework
- React community for frontend tools
