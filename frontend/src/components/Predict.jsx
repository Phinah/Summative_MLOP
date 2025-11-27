import { useState } from 'react'
import { predictImage } from '../services/api'

const Predict = () => {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [prediction, setPrediction] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0]
    if (selectedFile) {
      setFile(selectedFile)
      setPrediction(null)
      setError(null)
      
      // Create preview
      const reader = new FileReader()
      reader.onloadend = () => {
        setPreview(reader.result)
      }
      reader.readAsDataURL(selectedFile)
    }
  }

  const handlePredict = async () => {
    if (!file) {
      setError('Please select an image first')
      return
    }

    try {
      setLoading(true)
      setError(null)
      const result = await predictImage(file)
      setPrediction(result)
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Prediction failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Predict from a Single Medical Image</h2>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Upload an image (X-ray, etc.)
          </label>
          <input
            type="file"
            accept="image/jpeg,image/png,image/jpg"
            onChange={handleFileChange}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
        </div>

        {preview && (
          <div className="mb-4">
            <img
              src={preview}
              alt="Preview"
              className="max-w-full h-auto rounded-lg border border-gray-200"
            />
          </div>
        )}

        <button
          onClick={handlePredict}
          disabled={!file || loading}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          {loading ? 'Predicting...' : 'Predict'}
        </button>

        {error && (
          <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
            {error}
          </div>
        )}

        {prediction && (
          <div className="mt-6 space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <h3 className="font-semibold text-green-800 mb-2">Prediction Result</h3>
              <p className="text-lg">
                <strong>Predicted Class:</strong>{' '}
                <span className="text-green-700 font-bold">{prediction.predicted_class}</span>
              </p>
              <p className="text-lg mt-2">
                <strong>Confidence:</strong>{' '}
                <span className="text-green-700 font-bold">
                  {(prediction.confidence * 100).toFixed(2)}%
                </span>
              </p>
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <h3 className="font-semibold text-gray-800 mb-2">Class Probabilities</h3>
              <div className="space-y-2">
                {Object.entries(prediction.probabilities || {}).map(([className, prob]) => (
                  <div key={className} className="flex items-center justify-between">
                    <span className="text-gray-700">{className}:</span>
                    <div className="flex items-center space-x-2">
                      <div className="w-32 bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full"
                          style={{ width: `${prob * 100}%` }}
                        ></div>
                      </div>
                      <span className="text-gray-700 font-medium w-16 text-right">
                        {(prob * 100).toFixed(2)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Predict

