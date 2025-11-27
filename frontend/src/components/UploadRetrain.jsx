import { useState, useEffect } from 'react'
import { uploadTrainingData, retrainModel, getClasses } from '../services/api'

const UploadRetrain = () => {
  const [files, setFiles] = useState([])
  const [className, setClassName] = useState('')
  const [classes, setClasses] = useState([])
  const [uploadStatus, setUploadStatus] = useState(null)
  const [retrainStatus, setRetrainStatus] = useState(null)
  const [loading, setLoading] = useState(false)
  const [retrainLoading, setRetrainLoading] = useState(false)
  const [epochs, setEpochs] = useState(3)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchClasses = async () => {
      try {
        const data = await getClasses()
        setClasses(data.classes || [])
        if (data.classes && data.classes.length > 0) {
          setClassName(data.classes[0])
        }
      } catch (err) {
        console.error('Failed to fetch classes:', err)
      }
    }
    fetchClasses()
  }, [])

  const handleFileChange = (e) => {
    setFiles(Array.from(e.target.files))
    setUploadStatus(null)
    setError(null)
  }

  const handleUpload = async () => {
    if (files.length === 0) {
      setError('Please select at least one file')
      return
    }

    try {
      setLoading(true)
      setError(null)
      const result = await uploadTrainingData(files, className || null)
      setUploadStatus(result)
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Upload failed')
    } finally {
      setLoading(false)
    }
  }

  const handleRetrain = async () => {
    try {
      setRetrainLoading(true)
      setError(null)
      const result = await retrainModel(epochs)
      setRetrainStatus(result)
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Retraining failed')
    } finally {
      setRetrainLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Upload New Data & Trigger Retraining</h2>

      {/* Upload Section */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Upload New Training Data</h3>
        <p className="text-sm text-gray-600 mb-4">
          Upload multiple images that will be used to retrain the model. You can organize them by
          class or upload to a general folder.
        </p>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Class (Optional)
            </label>
            <select
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">General (extra folder)</option>
              {classes.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Upload Multiple Images
            </label>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/jpg"
              onChange={handleFileChange}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            />
            {files.length > 0 && (
              <p className="mt-2 text-sm text-gray-600">
                {files.length} file(s) selected
              </p>
            )}
          </div>

          <button
            onClick={handleUpload}
            disabled={files.length === 0 || loading}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {loading ? 'Uploading...' : 'Upload New Data'}
          </button>

          {uploadStatus && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-green-800">{uploadStatus.message}</p>
              {uploadStatus.uploaded_files && (
                <p className="text-sm text-green-700 mt-2">
                  Files uploaded: {uploadStatus.uploaded_files.length}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Retrain Section */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Trigger Retraining</h3>
        <p className="text-sm text-gray-600 mb-4">
          Retrain the existing model using the newly uploaded data. Make sure you have uploaded
          data before triggering retraining.
        </p>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Number of Epochs: {epochs}
            </label>
            <input
              type="range"
              min="1"
              max="10"
              value={epochs}
              onChange={(e) => setEpochs(parseInt(e.target.value))}
              className="w-full"
            />
          </div>

          <button
            onClick={handleRetrain}
            disabled={retrainLoading}
            className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {retrainLoading ? 'Retraining...' : 'Start Retraining'}
          </button>

          {retrainStatus && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-green-800 font-semibold">{retrainStatus.message}</p>
              {retrainStatus.metrics && (
                <div className="mt-4">
                  <p className="text-sm font-semibold text-gray-700 mb-2">New Metrics:</p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {Object.entries(retrainStatus.metrics).map(([key, value]) => (
                      <div key={key} className="text-sm">
                        <span className="text-gray-600 capitalize">{key.replace('_', ' ')}:</span>{' '}
                        <span className="font-medium">
                          {typeof value === 'number' ? value.toFixed(4) : String(value)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
          {error}
        </div>
      )}
    </div>
  )
}

export default UploadRetrain

