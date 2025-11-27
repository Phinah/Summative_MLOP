import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Health check
export const checkHealth = async () => {
  const response = await api.get('/health');
  return response.data;
};

// Get uptime
export const getUptime = async () => {
  const response = await api.get('/uptime');
  return response.data;
};

// Get classes
export const getClasses = async () => {
  const response = await api.get('/classes');
  return response.data;
};

// Get metrics
export const getMetrics = async () => {
  try {
    const response = await api.get('/metrics');
    return response.data;
  } catch (error) {
    if (error.response?.status === 404) {
      return null;
    }
    throw error;
  }
};

// Get visualization data
export const getVisualizationData = async () => {
  const response = await api.get('/visualizations');
  return response.data;
};

// Predict image
export const predictImage = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await api.post('/predict', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

// Upload training data
export const uploadTrainingData = async (files, className = null) => {
  const formData = new FormData();
  files.forEach((file) => {
    formData.append('files', file);
  });
  
  const params = className ? { class_name: className } : {};
  const response = await api.post('/upload-training-data', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    params,
  });
  return response.data;
};

// Retrain model
export const retrainModel = async (epochs = 3) => {
  const response = await api.post('/retrain', null, {
    params: { epochs },
  });
  return response.data;
};

// Train model
export const trainModel = async (epochs = 10) => {
  const response = await api.post('/train', null, {
    params: { epochs },
  });
  return response.data;
};

export default api;

