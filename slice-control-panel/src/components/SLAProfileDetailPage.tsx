"use client"

import { useState, useEffect } from "react"
import { useParams } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Clock, Database, Target, Zap, Wifi, AlertCircle, TrendingUp, BarChart3, Shield, Copy, Shuffle, Crosshair, Star, Video, Link } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import { networkSlicesApi } from '@/api/networkSlices'

interface SLAProfilePageProps {
    onBack?: () => void
    breadcrumb?: string[]
    
    sliceId?: string
}

interface SlaProfile {
  id: string
  createdAt: string
  updatedAt: string
}

interface SlaObjective {
  id: string
  metricName: string
  targetValue: number
  unit: string
  measurementInterval: string
  createdAt: string
}
    
export default function SLAProfileDetailPage({ onBack, breadcrumb, sliceId }: SLAProfilePageProps) {
  const params = useParams()
  const currentSliceId = sliceId || params?.id || "fd4a0f9c-8acf-458a-8364-ea1d18c1228d"
  
  // State for data
  const [slaProfile, setSlaProfile] = useState<SlaProfile | null>(null)
  const [slaObjectives, setSlaObjectives] = useState<SlaObjective[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Load SLA data
  useEffect(() => {
    const loadSLAData = async () => {
      try {
        setLoading(true)
        setError(null)

        // Get SLA profile
        const slaProfileData = await networkSlicesApi.getSlaProfileBySliceId(currentSliceId)
        setSlaProfile(slaProfileData)

        // Get SLA objectives
        const objectivesData = await networkSlicesApi.getSlaObjectivesByProfileId(slaProfileData.id)
        setSlaObjectives(objectivesData)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load SLA data')
        console.error('Error loading SLA data:', err)
      } finally {
        setLoading(false)
      }
    }

    if (currentSliceId) {
      loadSLAData()
    }
  }, [currentSliceId])

  // Helper function to format dates
  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    } catch {
      return dateString
    }
  }

  const formatInterval = (interval: string) => {
    if (!interval) return 'N/A'
    
    // Parse ISO 8601 duration string (PT1M, PT5M, PT1H, etc.)
    const match = interval.match(/^PT?(?:(\d+)D)?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/)
    if (!match) return interval
    
    const [, days, hours, minutes, seconds] = match
    const parts = []
    
    if (days) parts.push(`${days} days`)
    if (hours) parts.push(`${hours} hours`)
    if (minutes) parts.push(`${minutes} minutes`)
    if (seconds) parts.push(`${seconds} seconds`)
    
    return parts.length > 0 ? parts.join(' ') : '1 minute'
  }

  // Helper function to get metric icon
  const getMetricIcon = (metricName: string) => {
    const metric = metricName?.toLowerCase()
    
    // Latency related metrics
    if (metric?.includes('latency') || metric?.includes('delay') || metric?.includes('round_trip') || metric?.includes('transmission') || metric?.includes('connection')) 
      return <Clock className="w-4 h-4 text-orange-500" />
    
    // Throughput/Bandwidth related metrics  
    if (metric?.includes('throughput') || metric?.includes('bandwidth') || metric?.includes('data_rate'))
      return <TrendingUp className="w-4 h-4 text-green-500" />
    
    // Availability/Uptime related metrics
    if (metric?.includes('availability') || metric?.includes('uptime'))
      return <Wifi className="w-4 h-4 text-blue-500" />
    
    // Error/Loss related metrics
    if (metric?.includes('packet') || metric?.includes('loss') || metric?.includes('error') || metric?.includes('failure') || metric?.includes('out_of_order'))
      return <AlertCircle className="w-4 h-4 text-red-500" />
    
    // Jitter/Variance related metrics
    if (metric?.includes('jitter') || metric?.includes('variance'))
      return <BarChart3 className="w-4 h-4 text-purple-500" />
    
    // Reliability/Stability related metrics
    if (metric?.includes('reliability') || metric?.includes('stability'))
      return <Shield className="w-4 h-4 text-indigo-500" />
    
    // Duplication related metrics
    if (metric?.includes('duplication'))
      return <Copy className="w-4 h-4 text-yellow-500" />
    
    // Accuracy related metrics
    if (metric?.includes('accuracy') || metric?.includes('measurement') || metric?.includes('timestamp'))
      return <Crosshair className="w-4 h-4 text-cyan-500" />
    
    // Opinion/Score related metrics
    if (metric?.includes('opinion') || metric?.includes('score'))
      return <Star className="w-4 h-4 text-amber-500" />
    
    // Frame rate related metrics
    if (metric?.includes('frame') || metric?.includes('rate'))
      return <Video className="w-4 h-4 text-pink-500" />
    
    // Session/Continuity related metrics
    if (metric?.includes('session') || metric?.includes('continuity'))
      return <Link className="w-4 h-4 text-teal-500" />
    
    return <Target className="w-4 h-4 text-gray-500" />
  }

  // Helper function to get metric color classes
  const getMetricColors = (metricName: string) => {
    const metric = metricName?.toLowerCase()
    if (metric?.includes('latency')) return "bg-orange-50 text-orange-700 border-orange-200"
    if (metric?.includes('jitter')) return "bg-blue-50 text-blue-700 border-blue-200"
    if (metric?.includes('packet') || metric?.includes('loss')) return "bg-red-50 text-red-700 border-red-200"
    return "bg-gray-50 text-gray-700 border-gray-200"
  }

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading SLA profile...</p>
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-slate-800 mb-2">Error Loading SLA Profile</h2>
          <p className="text-slate-600 mb-4">{error}</p>
          <Button onClick={() => window.location.reload()}>Try Again</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header - keeping original design */}
      <div className="bg-slate-800 text-white p-4 shadow-lg">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center gap-4">
            {onBack && (
              <Button variant="ghost" size="sm" className="text-white hover:bg-slate-700" onClick={onBack}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Cloud Gaming Slice
              </Button>
            )}
            <div className="flex items-center gap-3">
              <Target className="w-6 h-6" />
              <h1 className="text-xl font-semibold">SLA Profile & Objectives</h1>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Profile Information Card */}
        <Card className="shadow-lg border-0 bg-white/80 backdrop-blur-sm">
          <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b">
            <CardTitle className="flex items-center gap-2 text-slate-800">
              <Database className="w-5 h-5 text-blue-600" />
              Profile Information
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <div className="text-sm font-medium text-slate-600">Profile ID</div>
                <div className="font-mono text-sm bg-slate-100 p-2 rounded border">
                  {slaProfile?.id || "N/A"}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-sm font-medium text-slate-600 flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  Created At
                </div>
                <div className="text-sm text-slate-800 bg-green-50 p-2 rounded border border-green-200">
                  {formatDate(slaProfile?.createdAt || "")}
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-sm font-medium text-slate-600 flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  Updated At
                </div>
                <div className="text-sm text-slate-800 bg-blue-50 p-2 rounded border border-blue-200">
                  {formatDate(slaProfile?.updatedAt || "")}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* SLA Objectives Card */}
        <Card className="shadow-lg border-0 bg-white/80 backdrop-blur-sm">
          <CardHeader className="bg-gradient-to-r from-emerald-50 to-teal-50 border-b">
            <CardTitle className="flex items-center gap-2 text-slate-800">
              <Target className="w-5 h-5 text-emerald-600" />
              SLA Objectives
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-slate-50/50">
                    <th className="text-left p-4 font-medium text-slate-700">Metric Name</th>
                    <th className="text-left p-4 font-medium text-slate-700">Target Value</th>
                    <th className="text-left p-4 font-medium text-slate-700">Unit</th>
                    <th className="text-left p-4 font-medium text-slate-700">Measurement Interval</th>
                    <th className="text-left p-4 font-medium text-slate-700">Created At</th>
                  </tr>
                </thead>
                <tbody>
                  {slaObjectives.length > 0 ? (
                    slaObjectives.map((objective) => (
                      <tr key={objective.id} className="border-b hover:bg-slate-50/50 transition-colors">
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            {getMetricIcon(objective.metricName)}
                            <span className="font-medium">{objective.metricName}</span>
                          </div>
                        </td>
                        <td className="p-4">
                          <Badge variant="outline" className={getMetricColors(objective.metricName)}>
                            {objective.targetValue}
                          </Badge>
                        </td>
                        <td className="p-4 text-slate-600">{objective.unit}</td>
                        <td className="p-4">
                          <Badge variant="secondary" className="bg-slate-100">
                            {formatInterval(objective.measurementInterval)}
                          </Badge>
                        </td>
                        <td className="p-4 text-sm text-slate-600">{formatDate(objective.createdAt)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="p-8 text-center">
                        <div className="space-y-2">
                          <Target className="w-8 h-8 text-slate-300 mx-auto" />
                          <p className="text-slate-500">No SLA objectives found</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Resource Profile Card */}
        <Card className="shadow-lg border-0 bg-white/80 backdrop-blur-sm">
          <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50 border-b">
            <CardTitle className="flex items-center gap-2 text-slate-800">
              <Database className="w-5 h-5 text-purple-600" />
              Resource Profile & NF Capacities
            </CardTitle>
          </CardHeader>
          <CardContent className="p-12">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 mx-auto bg-slate-100 rounded-full flex items-center justify-center">
                <Database className="w-8 h-8 text-slate-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-800 mb-2">No Resource Profile</h3>
                <p className="text-slate-600 max-w-md mx-auto">
                  This network slice does not have an associated resource profile
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}