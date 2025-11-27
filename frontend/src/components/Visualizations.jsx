import { useState, useEffect } from 'react'
import { getVisualizationData } from '../services/api'
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042']

const Visualizations = () => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const visualizationData = await getVisualizationData()
        setData(visualizationData)
        setError(null)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  if (loading) {
    return <div className="text-center py-8">Loading visualizations...</div>
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
        Error: {error}
      </div>
    )
  }

  if (!data) {
    return <div className="text-center py-8">No data available</div>
  }

  // Prepare data for charts
  const classDistributionData = Object.entries(data.class_distribution || {}).map(
    ([name, stats]) => ({
      name,
      train: stats.train,
      test: stats.test,
      total: stats.total,
    })
  )

  const pieData = classDistributionData.map((item) => ({
    name: item.name,
    value: item.total,
  }))

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Data Visualizations</h2>

      {/* Dataset Statistics */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Dataset Statistics</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="border rounded p-3 text-center">
            <div className="text-sm text-gray-600">Total Train Images</div>
            <div className="text-2xl font-bold text-blue-600">
              {data.dataset_stats?.total_train || 0}
            </div>
          </div>
          <div className="border rounded p-3 text-center">
            <div className="text-sm text-gray-600">Total Test Images</div>
            <div className="text-2xl font-bold text-green-600">
              {data.dataset_stats?.total_test || 0}
            </div>
          </div>
          <div className="border rounded p-3 text-center">
            <div className="text-sm text-gray-600">Total Images</div>
            <div className="text-2xl font-bold text-purple-600">
              {data.dataset_stats?.total_images || 0}
            </div>
          </div>
          <div className="border rounded p-3 text-center">
            <div className="text-sm text-gray-600">Number of Classes</div>
            <div className="text-2xl font-bold text-orange-600">
              {data.dataset_stats?.num_classes || 0}
            </div>
          </div>
        </div>
      </div>

      {/* Visualization 1: Class Distribution Bar Chart */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">
          Visualization 1: Class Distribution Analysis
        </h3>
        <p className="text-sm text-gray-600 mb-4">
          This chart shows the distribution of images across different classes in the training and
          test datasets. It helps identify class imbalance which can affect model performance.
        </p>
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={classDistributionData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="train" fill="#8884d8" name="Train" />
            <Bar dataKey="test" fill="#82ca9d" name="Test" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Visualization 2: Class Distribution Pie Chart */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">
          Visualization 2: Class Proportion Analysis
        </h3>
        <p className="text-sm text-gray-600 mb-4">
          This pie chart visualizes the proportion of each class in the total dataset. It provides
          insights into dataset balance and helps understand the representation of each class.
        </p>
        <ResponsiveContainer width="100%" height={400}>
          <PieChart>
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
              outerRadius={120}
              fill="#8884d8"
              dataKey="value"
            >
              {pieData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Visualization 3: Model Performance Metrics */}
      {data.training_history?.has_history && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">
            Visualization 3: Model Performance Metrics
          </h3>
          <p className="text-sm text-gray-600 mb-4">
            This visualization displays the latest model performance metrics including accuracy,
            precision, recall, and loss. These metrics help evaluate how well the model performs
            on the test dataset.
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.entries(data.training_history.latest_metrics || {}).map(([key, value]) => (
              <div key={key} className="border rounded p-4 text-center">
                <div className="text-sm text-gray-600 capitalize mb-2">
                  {key.replace('_', ' ')}
                </div>
                <div className="text-3xl font-bold text-blue-600">
                  {typeof value === 'number' ? value.toFixed(4) : String(value)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Additional Feature Interpretations */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Feature Interpretations</h3>
        <div className="space-y-4 text-sm text-gray-700">
          <div className="border-l-4 border-blue-500 pl-4">
            <h4 className="font-semibold mb-2">1. Class Distribution Analysis</h4>
            <p>
              The class distribution reveals the balance of the dataset. An imbalanced dataset
              (e.g., 70% PNEUMONIA, 30% NORMAL) can lead to biased model predictions. The model
              may favor the majority class, requiring techniques like class weighting or
              oversampling.
            </p>
          </div>
          <div className="border-l-4 border-green-500 pl-4">
            <h4 className="font-semibold mb-2">2. Dataset Size Analysis</h4>
            <p>
              The total number of images (train + test) indicates the dataset's scale. Larger
              datasets generally lead to better model generalization. The train/test split ratio
              (typically 80/20) ensures sufficient training data while maintaining a robust
              evaluation set.
            </p>
          </div>
          <div className="border-l-4 border-purple-500 pl-4">
            <h4 className="font-semibold mb-2">3. Model Performance Metrics</h4>
            <p>
              The performance metrics (accuracy, precision, recall) provide insights into model
              quality. High accuracy with balanced precision and recall indicates a well-performing
              model. Discrepancies between metrics may suggest class-specific performance issues
              that need attention.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Visualizations

