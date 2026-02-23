"use client"

import React, { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import ProfileMatching from '@/components/ProfileMatching'
import { createDefaultProfileMatchingRequest, validateProfileMatchingRequest } from '@/lib/profileMatchingUtils'
import type { RequiredMetricDto, ProfileMatchingRequestDto } from '@/types/api'
import { Plus, Trash2, Play, Settings, CheckCircle } from 'lucide-react'

export default function ProfileMatchingDemoPage() {
  const [request, setRequest] = useState<ProfileMatchingRequestDto>(createDefaultProfileMatchingRequest())
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null)
  const [validationErrors, setValidationErrors] = useState<string[]>([])

  const handleMetricChange = (index: number, field: keyof RequiredMetricDto, value: string | number) => {
    const newRequest = { ...request }
    newRequest.requiredMetrics[index] = {
      ...newRequest.requiredMetrics[index],
      [field]: value
    }
    setRequest(newRequest)
    validateRequest(newRequest)
  }

  const addMetric = () => {
    const newMetric: RequiredMetricDto = {
      name: '',
      requiredValue: 0,
      direction: 'meet',
      unit: ''
    }
    setRequest({
      ...request,
      requiredMetrics: [...request.requiredMetrics, newMetric]
    })
  }

  const removeMetric = (index: number) => {
    const newRequest = { ...request }
    newRequest.requiredMetrics.splice(index, 1)
    setRequest(newRequest)
    validateRequest(newRequest)
  }

  const validateRequest = (req: ProfileMatchingRequestDto) => {
    const errors = validateProfileMatchingRequest(req)
    setValidationErrors(errors)
  }

  const handleProfileSelect = (profileId: string) => {
    setSelectedProfileId(profileId)
  }

  const resetToDefaults = () => {
    setRequest(createDefaultProfileMatchingRequest())
    setSelectedProfileId(null)
    setValidationErrors([])
  }

  return (
    <div className="container mx-auto py-8 space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold mb-2">Profile Matching Demo</h1>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Test the profile matching algorithm by defining slice requirements and comparing them with existing SLA profiles.
          The system will automatically find the best matching profiles based on metric similarity and name-based bonuses.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Configuration Panel */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Slice Requirements Configuration
            </CardTitle>
            <CardDescription>
              Define the metrics and requirements for your network slice
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-4">
            {/* Slice Type and Application Type */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="sliceType">Slice Type</Label>
                <Select 
                  value={request.sliceType || ''} 
                  onValueChange={(value) => setRequest({ ...request, sliceType: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select slice type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="eMBB">eMBB (Enhanced Mobile Broadband)</SelectItem>
                    <SelectItem value="URLLC">URLLC (Ultra-Reliable Low Latency)</SelectItem>
                    <SelectItem value="mMTC">mMTC (Massive Machine Type Communication)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="applicationType">Application Type</Label>
                <Input
                  id="applicationType"
                  placeholder="e.g., videoStreaming, cloudGaming, iot"
                  value={request.applicationType || ''}
                  onChange={(e) => setRequest({ ...request, applicationType: e.target.value })}
                />
              </div>
            </div>

            <Separator />

            {/* Metrics Configuration */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <Label className="text-base font-medium">Required Metrics</Label>
                <Button onClick={addMetric} size="sm" variant="outline">
                  <Plus className="w-4 h-4 mr-1" />
                  Add Metric
                </Button>
              </div>

              <div className="space-y-3">
                {request.requiredMetrics.map((metric, index) => (
                  <div key={index} className="border rounded-lg p-3 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-600">Metric {index + 1}</span>
                      <Button
                        onClick={() => removeMetric(index)}
                        size="sm"
                        variant="ghost"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label htmlFor={`metric-${index}-name`}>Metric Name</Label>
                        <Input
                          id={`metric-${index}-name`}
                          placeholder="e.g., latency_requirement_ms"
                          value={metric.name}
                          onChange={(e) => handleMetricChange(index, 'name', e.target.value)}
                        />
                      </div>
                      
                      <div>
                        <Label htmlFor={`metric-${index}-direction`}>Direction</Label>
                        <Select 
                          value={metric.direction} 
                          onValueChange={(value) => handleMetricChange(index, 'direction', value)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="minimize">Minimize (Lower is better)</SelectItem>
                            <SelectItem value="maximize">Maximize (Higher is better)</SelectItem>
                            <SelectItem value="meet">Meet (Exact match)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label htmlFor={`metric-${index}-value`}>Required Value</Label>
                        <Input
                          id={`metric-${index}-value`}
                          type="number"
                          step="0.001"
                          placeholder="0"
                          value={metric.requiredValue}
                          onChange={(e) => handleMetricChange(index, 'requiredValue', parseFloat(e.target.value) || 0)}
                        />
                      </div>
                      
                      <div>
                        <Label htmlFor={`metric-${index}-unit`}>Unit</Label>
                        <Input
                          id={`metric-${index}-unit`}
                          placeholder="e.g., ms, %, MHz"
                          value={metric.unit}
                          onChange={(e) => handleMetricChange(index, 'unit', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Validation Errors */}
            {validationErrors.length > 0 && (
              <div className="space-y-2">
                <Label className="text-red-600 font-medium">Validation Errors:</Label>
                <ul className="space-y-1">
                  {validationErrors.map((error, index) => (
                    <li key={index} className="text-sm text-red-600 flex items-center gap-2">
                      <div className="w-2 h-2 bg-red-600 rounded-full"></div>
                      {error}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-2 pt-2">
              <Button onClick={resetToDefaults} variant="outline" className="flex-1">
                Reset to Defaults
              </Button>
              <Button 
                onClick={() => validateRequest(request)} 
                variant="outline" 
                className="flex-1"
              >
                Validate
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Profile Matching Results */}
        <div className="space-y-4">
          <ProfileMatching
            requiredMetrics={request.requiredMetrics}
            sliceType={request.sliceType}
            applicationType={request.applicationType}
            onProfileSelect={handleProfileSelect}
          />

          {/* Selected Profile Info */}
          {selectedProfileId && (
            <Card className="border-green-200 bg-green-50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-green-800">
                  <CheckCircle className="w-5 h-5" />
                  Profile Selected
                </CardTitle>
                <CardDescription className="text-green-700">
                  You have selected an SLA profile for your slice
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="bg-green-100 text-green-800">
                      Profile ID: {selectedProfileId}
                    </Badge>
                  </div>
                  <p className="text-sm text-green-700">
                    This profile will be used for your network slice. You can now proceed with slice creation.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Algorithm Explanation */}
      <Card>
        <CardHeader>
          <CardTitle>How Profile Matching Works</CardTitle>
          <CardDescription>
            Understanding the profile matching algorithm
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium mb-2">Metric Scoring</h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-start gap-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                  <span><strong>Minimize:</strong> distance = max(0, profileValue - requiredValue)</span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full mt-2"></div>
                  <span><strong>Maximize:</strong> distance = max(0, requiredValue - profileValue)</span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-2 h-2 bg-gray-500 rounded-full mt-2"></div>
                  <span><strong>Meet:</strong> distance = |profileValue - requiredValue|</span>
                </li>
              </ul>
              <p className="text-sm text-gray-500 mt-2">
                Metric Score = 1 / (1 + distance)
              </p>
            </div>
            
            <div>
              <h4 className="font-medium mb-2">Bonus Points</h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-start gap-2">
                  <div className="w-2 h-2 bg-purple-500 rounded-full mt-2"></div>
                  <span><strong>Slice Type Match:</strong> +0.1 if profile name contains slice type</span>
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-2 h-2 bg-purple-500 rounded-full mt-2"></div>
                  <span><strong>Application Type Match:</strong> +0.1 if profile name contains application type</span>
                </li>
              </ul>
              <p className="text-sm text-gray-500 mt-2">
                Final Score = Base Score + Bonus Points
              </p>
            </div>
          </div>
          
          <div className="bg-blue-50 p-4 rounded-lg">
            <h4 className="font-medium text-blue-800 mb-2">Base Score Calculation</h4>
            <p className="text-sm text-blue-700">
              Base Score = Sum of all metric scores / Number of required metrics
            </p>
            <p className="text-sm text-blue-600 mt-1">
              Profiles are ranked by final score, with the highest scoring profile marked as recommended.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
