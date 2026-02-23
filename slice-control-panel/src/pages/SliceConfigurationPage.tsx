import React from 'react'
import { SliceConfigurationForm } from '../components/SliceConfigurationForm'
import { SliceConfigurationAnalysis } from '../api/sliceConfiguration'

export default function SliceConfigurationPage() {
  const handleAnalysisComplete = (analysis: SliceConfigurationAnalysis) => {
    // You can add additional logic here, such as:
    // - Saving the analysis to local storage
    // - Sending analytics data
    // - Updating global state
    console.log('Slice configuration analysis completed:', analysis)
  }

  return (
    <div className="container mx-auto py-6 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Network Slice Configuration Assistant
        </h1>
        <p className="text-lg text-gray-600">
          AI-powered analysis and requirement generation for 5G network slices
        </p>
      </div>

      <SliceConfigurationForm onAnalysisComplete={handleAnalysisComplete} />
    </div>
  )
} 