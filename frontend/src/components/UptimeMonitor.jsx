import { useState, useEffect } from 'react'
import { checkHealth, getUptime, getMetrics } from '../services/api'

const UptimeMonitor = () => {
  const [health, setHealth] = useState(null)
  const [uptime, setUptime] = useState(null)
  const [metrics, setMetrics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        const [healthData, uptimeData, metricsData] = await Promise.all([
          checkHealth().catch(() => null),
          getUptime().catch(() => null),
          getMetrics().catch(() => null),
        ])
        setHealth(healthData)
        setUptime(uptimeData)
        setMetrics(metricsData)
        setError(null)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
    const interval = setInterval(fetchData, 5000) // Update every 5 seconds

    return () => clearInterval(interval)
  }, [])

  if (loading) {
    return <div className="text-center py-8">Loading...</div>
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Model Uptime & Metrics</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* API Health */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">API Health</h3>
          {health ? (
            <div>
              <div className="flex items-center mb-2">
                <span className="w-3 h-3 bg-green-500 rounded-full mr-2"></span>
                <span className="text-green-700 font-medium">API is running</span>
              </div>
              <div className="mt-4 text-sm text-gray-600">
                <p><strong>Status:</strong> {health.status}</p>
                <p><strong>Message:</strong> {health.message}</p>
              </div>
            </div>
          ) : (
            <div className="flex items-center">
              <span className="w-3 h-3 bg-red-500 rounded-full mr-2"></span>
              <span className="text-red-700">API is not reachable</span>
            </div>
          )}
        </div>

        {/* Uptime */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Uptime</h3>
          {uptime ? (
            <div className="text-sm text-gray-600 space-y-2">
              <p><strong>Uptime:</strong> {uptime.uptime_formatted}</p>
              <p><strong>Start Time:</strong> {new Date(uptime.start_time).toLocaleString()}</p>
              <p><strong>Current Time:</strong> {new Date(uptime.current_time).toLocaleString()}</p>
              <p><strong>Uptime (seconds):</strong> {uptime.uptime_seconds}</p>
            </div>
          ) : (
            <p className="text-gray-500">Uptime data not available</p>
          )}
        </div>
      </div>

      {/* Metrics */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Latest Model Metrics</h3>
        {metrics ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.entries(metrics).map(([key, value]) => (
              <div key={key} className="border rounded p-3">
                <div className="text-sm text-gray-600 capitalize">{key.replace('_', ' ')}</div>
                <div className="text-2xl font-bold text-blue-600">
                  {typeof value === 'number' ? value.toFixed(4) : String(value)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500">No metrics available. Train the model first.</p>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
          Error: {error}
        </div>
      )}
    </div>
  )
}

export default UptimeMonitor

