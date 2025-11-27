import { useState, useEffect } from 'react'
import UptimeMonitor from './UptimeMonitor'
import Visualizations from './Visualizations'
import Predict from './Predict'
import UploadRetrain from './UploadRetrain'

const Dashboard = ({ activeTab }) => {
  switch (activeTab) {
    case 'status':
      return <UptimeMonitor />
    case 'visualizations':
      return <Visualizations />
    case 'predict':
      return <Predict />
    case 'upload-retrain':
      return <UploadRetrain />
    default:
      return <UptimeMonitor />
  }
}

export default Dashboard

