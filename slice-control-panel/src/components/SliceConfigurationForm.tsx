import React, { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Textarea } from './ui/textarea'
import { Alert, AlertDescription } from './ui/alert'
import { Badge } from './ui/badge'
import { sliceConfigurationApi, SliceConfigurationAnalysis as AnalysisType } from '../api/sliceConfiguration'
import { useToast } from '../hooks/use-toast'
import { Loader2, Zap, Brain, Shield, Target, TrendingUp, TrendingDown, Activity } from 'lucide-react'

interface SliceConfigurationFormProps {
  onAnalysisComplete?: (analysis: AnalysisType) => void
}

export function SliceConfigurationForm({ onAnalysisComplete }: SliceConfigurationFormProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [analysis, setAnalysis] = useState<AnalysisType | null>(null)
  const [formData, setFormData] = useState({
    sliceName: '',
    sliceServiceType: '',
    slicePurpose: '',
    userCount: '1000'
  })

  const sliceTypeOptions = [
    { value: '1', label: 'eMBB - Enhanced Mobile Broadband' },
    { value: '2', label: 'URLLC - Ultra-Reliable Low-Latency Communications' },
    { value: '3', label: 'mMTC - Massive Machine Type Communications' }
  ]

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const validateForm = () => {
    if (!formData.sliceName.trim()) {
      toast({
        title: "Validation Error",
        description: "Slice name is required",
        variant: "destructive"
      })
      return false
    }

    if (!formData.sliceServiceType) {
      toast({
        title: "Validation Error",
        description: "Slice service type is required",
        variant: "destructive"
      })
      return false
    }

    const userCount = parseInt(formData.userCount)
    if (isNaN(userCount) || userCount <= 0) {
      toast({
        title: "Validation Error",
        description: "User count must be a positive number",
        variant: "destructive"
      })
      return false
    }

    return true
  }

  const handleAnalyze = async () => {
    if (!validateForm()) return

    setLoading(true)
    try {
      const request = {
        sliceName: formData.sliceName.trim(),
        sliceServiceType: parseInt(formData.sliceServiceType),
        slicePurpose: formData.slicePurpose.trim() || undefined,
        userCount: parseInt(formData.userCount)
      }

      const result = await sliceConfigurationApi.analyze(request)
      setAnalysis(result)
      onAnalysisComplete?.(result)

      toast({
        title: "Analysis Complete",
        description: `Generated ${Object.keys(result.aiGeneratedMetrics).length} AI-based requirements for ${result.sliceName}`,
      })
    } catch (error) {
      console.error('Analysis error:', error)
      toast({
        title: "Analysis Failed",
        description: "Failed to analyze slice configuration. Please try again.",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setFormData({
      sliceName: '',
      sliceServiceType: '',
      slicePurpose: '',
      userCount: '1000'
    })
    setAnalysis(null)
  }

  const getDirectionIcon = (direction: string) => {
    switch (direction) {
      case 'minimize': return <TrendingDown className="w-4 h-4" />
      case 'maximize': return <TrendingUp className="w-4 h-4" />
      case 'match': return <Target className="w-4 h-4" />
      default: return <Activity className="w-4 h-4" />
    }
  }

  const getConfidenceColor = (confidence: string) => {
    switch (confidence) {
      case 'high': return 'bg-green-100 text-green-800 border-green-200'
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'low': return 'bg-red-100 text-red-800 border-red-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getSliceTypeColor = (type: number) => {
    switch (type) {
      case 2: return 'bg-red-100 text-red-800 border-red-200' // URLLC
      case 1: return 'bg-blue-100 text-blue-800 border-blue-200' // eMBB
      case 3: return 'bg-green-100 text-green-800 border-green-200' // mMTC
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getSliceTypeName = (type: number) => {
    switch (type) {
      case 1: return 'eMBB'
      case 2: return 'URLLC'
      case 3: return 'mMTC'
      default: return 'Unknown'
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5" />
            Network Slice Configuration Assistant
          </CardTitle>
          <CardDescription>
            AI-powered slice configuration analysis with automatic requirement generation
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="sliceName">Slice Name *</Label>
              <Input
                id="sliceName"
                value={formData.sliceName}
                onChange={(e) => handleInputChange('sliceName', e.target.value)}
                placeholder="e.g., URLLC_Remote_Surgery"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="sliceServiceType">Slice Service Type *</Label>
              <Select value={formData.sliceServiceType} onValueChange={(value) => handleInputChange('sliceServiceType', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select slice type" />
                </SelectTrigger>
                <SelectContent>
                  {sliceTypeOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="userCount">Estimated Active Users *</Label>
              <Input
                id="userCount"
                type="number"
                value={formData.userCount}
                onChange={(e) => handleInputChange('userCount', e.target.value)}
                placeholder="e.g., 1000"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="slicePurpose">Slice Purpose (Optional)</Label>
            <Textarea
              id="slicePurpose"
              value={formData.slicePurpose}
              onChange={(e) => handleInputChange('slicePurpose', e.target.value)}
              placeholder="Describe the purpose of this slice (e.g., 'Remote surgery with ultra-low latency requirements')"
              rows={3}
            />
            <p className="text-sm text-gray-600">
              Providing a detailed purpose will enable AI to generate additional SLA requirements
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4">
            <Button 
              onClick={handleAnalyze} 
              disabled={loading}
              className="flex items-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Brain className="w-4 h-4" />
                  Analyze Configuration
                </>
              )}
            </Button>
            
            <Button 
              variant="outline" 
              onClick={handleReset}
              disabled={loading}
            >
              Reset
            </Button>
          </div>

          {/* Help Information */}
          <Alert>
            <Shield className="h-4 w-4" />
            <AlertDescription>
              <strong>Note:</strong> This assistant generates authoritative metrics from existing system calculations and uses AI to generate additional SLA requirements based on your slice purpose. 
              Authoritative metrics are never modified by AI.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      {/* Analysis Results */}
      {analysis && (
        <div className="space-y-6">
          {/* Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5" />
                Analysis Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <div className="text-sm font-medium text-gray-600">Slice Name</div>
                  <div className="text-lg font-semibold">{analysis.sliceName}</div>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <div className="text-sm font-medium text-gray-600">Slice Type</div>
                  <Badge className={getSliceTypeColor(analysis.sliceServiceType)}>
                    {getSliceTypeName(analysis.sliceServiceType)}
                  </Badge>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <div className="text-sm font-medium text-gray-600">Authoritative Metrics</div>
                  <div className="text-lg font-semibold text-blue-600">{Object.keys(analysis.authoritativeMetrics).length}</div>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <div className="text-sm font-medium text-gray-600">AI-Generated Metrics</div>
                  <div className="text-lg font-semibold text-green-600">{Object.keys(analysis.aiGeneratedMetrics).length}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Authoritative Metrics */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Authoritative Metrics (System Calculated)
              </CardTitle>
              <CardDescription>
                These metrics are calculated by the system and are considered authoritative
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.entries(analysis.authoritativeMetrics).map(([key, metric]) => (
                  <div key={key} className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {getDirectionIcon(metric.direction)}
                        <h4 className="font-semibold">{key.replace(/_/g, ' ')}</h4>
                        <Badge className="bg-blue-100 text-blue-800 border-blue-200">
                          Authoritative
                        </Badge>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-bold text-blue-600">
                          {metric.targetValue.toLocaleString()}
                        </p>
                        <p className="text-sm text-gray-500">{metric.unit}</p>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{metric.reason}</p>
                    <p className="text-xs text-gray-500">Source: {metric.source}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* AI-Generated Metrics */}
          {Object.keys(analysis.aiGeneratedMetrics).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="w-5 h-5" />
                  AI-Generated Metrics
                </CardTitle>
                <CardDescription>
                  Additional requirements generated by AI based on slice purpose
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Object.entries(analysis.aiGeneratedMetrics).map(([key, metric]) => (
                    <div key={key} className="p-4 border rounded-lg bg-green-50">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          {getDirectionIcon(metric.direction)}
                          <h4 className="font-semibold">{key.replace(/_/g, ' ')}</h4>
                          <Badge className={getConfidenceColor(metric.confidence)}>
                            {metric.confidence} confidence
                          </Badge>
                        </div>
                        <div className="text-right">
                          <p className="text-xl font-bold text-green-600">
                            {metric.targetValue.toLocaleString()}
                          </p>
                          <p className="text-sm text-gray-500">{metric.unit}</p>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{metric.reason}</p>
                      <p className="text-xs text-gray-500">Source: {metric.source}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Combined Requirements */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="w-5 h-5" />
                Combined Requirements
              </CardTitle>
              <CardDescription>
                All requirements (authoritative + AI-generated) for the slice
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.entries(analysis.combinedRequirements).map(([key, metric]) => (
                  <div key={key} className={`p-4 border rounded-lg ${metric.isAuthoritative ? 'bg-blue-50' : 'bg-green-50'}`}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {getDirectionIcon(metric.direction)}
                        <h4 className="font-semibold">{key.replace(/_/g, ' ')}</h4>
                        <Badge className={metric.isAuthoritative ? 
                          'bg-blue-100 text-blue-800 border-blue-200' : 
                          getConfidenceColor(metric.confidence)}>
                          {metric.isAuthoritative ? 'Authoritative' : `${metric.confidence} confidence`}
                        </Badge>
                      </div>
                      <div className="text-right">
                        <p className={`text-xl font-bold ${metric.isAuthoritative ? 'text-blue-600' : 'text-green-600'}`}>
                          {metric.targetValue.toLocaleString()}
                        </p>
                        <p className="text-sm text-gray-500">{metric.unit}</p>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{metric.reason}</p>
                    <p className="text-xs text-gray-500">Source: {metric.source}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
} 