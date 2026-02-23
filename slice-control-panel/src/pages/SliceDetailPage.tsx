"use client" // Next.js App Router kullanıyorsanız bu satırı ekleyin

import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Progress } from "@/components/ui/progress"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { ArrowLeft, Gamepad2, Signal, Zap, Shield, TrendingUp, Clock, Target, Settings, Activity, Eye, Info, CheckCircle, AlertTriangle, ChevronRight, Home, Wifi, Database, AlertCircle } from 'lucide-react'
import { networkSlicesApi } from '@/api/networkSlices'
import { api } from '@/api/index'
import type { NetworkSliceDto } from '@/types/api'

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

interface ResourceProfile {
  id: string
  name: string
  createdAt: string
}

export default function SliceDetailPage() {
  const params = useParams()
  const navigate = useNavigate()
  const sliceId = params?.id
  
  const [currentView, setCurrentView] = useState<"slice" | "sla">("slice")
  const [breadcrumb, setBreadcrumb] = useState<string[]>(["Network Slices", "Loading..."])
  
  // State for data
  const [slice, setSlice] = useState<NetworkSliceDto | null>(null)
  const [slaProfile, setSlaProfile] = useState<SlaProfile | null>(null)
  const [slaObjectives, setSlaObjectives] = useState<SlaObjective[]>([])
  const [resourceProfile, setResourceProfile] = useState<ResourceProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Load slice data
  useEffect(() => {
    // If no slice ID, redirect to slice list
    if (!sliceId) {
      navigate('/slices')
      return
    }

    const loadSliceData = async () => {
      try {
        setLoading(true)
        setError(null)

        // Get slice details
        const sliceData = await networkSlicesApi.getById(sliceId!)
        setSlice(sliceData)
        setBreadcrumb(["Network Slices", sliceData.name || "Slice Details"])

        // Get SLA profile if slice has one
        if (sliceData.slaProfileId) {
          try {
            // Get SLA profile by ID
            const slaProfileData = await api.get(`/slaprofiles/${sliceData.slaProfileId}`)
            setSlaProfile(slaProfileData as SlaProfile)

            // Get SLA objectives using the profile ID
            const objectivesData = await networkSlicesApi.getSlaObjectivesByProfileId(sliceData.slaProfileId)
            setSlaObjectives(objectivesData)
          } catch (slaError) {
            console.warn('SLA data not available:', slaError)
          }
        }

        // Get resource profile if slice has one
        if (sliceData.resourceProfileId) {
          try {
            const resourceProfileData = await networkSlicesApi.getResourceProfileById(sliceData.resourceProfileId)
            setResourceProfile(resourceProfileData)
          } catch (resourceError) {
            console.warn('Resource profile not available:', resourceError)
          }
        }
      } catch (err) {
        // If 404 or slice not found, redirect to slice list
        if (err instanceof Error && (err.message.includes('404') || err.message.includes('Not Found'))) {
          navigate('/slices')
          return
        }
        setError(err instanceof Error ? err.message : 'Failed to load slice data')
        console.error('Error loading slice data:', err)
    } finally {
      setLoading(false)
    }
  }

    if (sliceId) {
      loadSliceData()
    }
  }, [sliceId])

  const handleNavigateToSLA = () => {
    // Force scroll to top immediately
    window.scrollTo(0, 0)
    document.documentElement.scrollTop = 0
    document.body.scrollTop = 0
    
    setCurrentView("sla")
    setBreadcrumb(["Network Slices", slice?.name || "Slice Details", "SLA Profile"])
    
    // Force scroll again after state change
    setTimeout(() => {
      window.scrollTo(0, 0)
      document.documentElement.scrollTop = 0
      document.body.scrollTop = 0
    }, 0)
  }

  const handleBackToSlice = () => {
    // Force scroll to top immediately
    window.scrollTo(0, 0)
    document.documentElement.scrollTop = 0
    document.body.scrollTop = 0
    
    setCurrentView("slice")
    setBreadcrumb(["Network Slices", slice?.name || "Slice Details"])
    
    // Force scroll again after state change
    setTimeout(() => {
      window.scrollTo(0, 0)
      document.documentElement.scrollTop = 0
      document.body.scrollTop = 0
    }, 0)
  }

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/30 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading slice details...</p>
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/30 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-slate-800 mb-2">Error Loading Slice</h2>
          <p className="text-slate-600 mb-4">{error}</p>
          <Button onClick={() => navigate('/slices')}>Back to Slices</Button>
        </div>
      </div>
    )
  }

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

  // Helper function to get status badge
  const getStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active':
        return (
          <Badge className="bg-green-100 text-green-800 border-green-200 hover:bg-green-100">
            <CheckCircle className="w-3 h-3 mr-1" />
            Active
          </Badge>
        )
      case 'inactive':
        return (
          <Badge className="bg-red-100 text-red-800 border-red-200 hover:bg-red-100">
            <AlertCircle className="w-3 h-3 mr-1" />
            Inactive
          </Badge>
        )
      default:
        return (
          <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200 hover:bg-yellow-100">
            <AlertTriangle className="w-3 h-3 mr-1" />
            {status || 'Unknown'}
          </Badge>
        )
    }
  }

  // Cloud Gaming Slice Sayfası İçeriği
  const CloudGamingSliceView = () => {
  return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/30">
        {/* Enhanced Header with Status */}
        <div className="bg-white border-b shadow-sm">
          <div className="max-w-7xl mx-auto">
            {/* Breadcrumb Navigation */}
            <div className="px-6 py-3 border-b border-slate-100">
              <nav className="flex items-center space-x-2 text-sm">
                <Home className="w-4 h-4 text-slate-400" />
                {breadcrumb?.map((item, index) => (
                  <div key={index} className="flex items-center">
                    <ChevronRight className="w-4 h-4 text-slate-400 mx-2" />
                    <span className={index === breadcrumb.length - 1 ? "text-slate-900 font-medium" : "text-slate-500"}>
                      {item}
                    </span>
                  </div>
                ))}
              </nav>
            </div>

            {/* Main Header */}
            <div className="px-6 py-4">
      <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-slate-600 hover:bg-slate-100"
                    onClick={() => navigate('/slices')}
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Slices
          </Button>
                  <Separator orientation="vertical" className="h-6" />
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <Gamepad2 className="w-6 h-6 text-blue-600" />
                    </div>
          <div>
                      <h1 className="text-2xl font-bold text-slate-900">{slice?.name || 'Loading...'}</h1>
                      <p className="text-sm text-slate-600">Network Slice Comprehensive Details</p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {getStatusBadge(slice?.status || '')}
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="outline" size="sm">
                        <Info className="w-4 h-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>View slice documentation</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto p-6 space-y-6">
          {/* Key Metrics Overview */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="border-0 shadow-sm bg-white/80 backdrop-blur-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">Latency</p>
                    <p className="text-2xl font-bold text-orange-600">{slice?.latencyRequirementMs || 'N/A'}ms</p>
                  </div>
                  <div className="p-2 bg-orange-100 rounded-lg">
                    <Zap className="w-5 h-5 text-orange-600" />
                  </div>
                </div>
                <Progress value={85} className="mt-2 h-2" />
                <p className="text-xs text-slate-500 mt-1">Target: ≤{slice?.latencyRequirementMs || 'N/A'}ms</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm bg-white/80 backdrop-blur-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">Reliability</p>
                    <p className="text-2xl font-bold text-green-600">{slice?.reliability || 'N/A'}%</p>
                  </div>
                  <div className="p-2 bg-green-100 rounded-lg">
                    <Shield className="w-5 h-5 text-green-600" />
                  </div>
                </div>
                <Progress value={slice?.reliability || 0} className="mt-2 h-2" />
                <p className="text-xs text-slate-500 mt-1">Target: ≥{slice?.reliability || 'N/A'}%</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm bg-white/80 backdrop-blur-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">Bandwidth</p>
                    <p className="text-2xl font-bold text-blue-600">{slice?.bandwidthMhz || 'N/A'}MHz</p>
                  </div>
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Signal className="w-5 h-5 text-blue-600" />
                  </div>
                </div>
                <Progress value={75} className="mt-2 h-2" />
                <p className="text-xs text-slate-500 mt-1">Utilization: 75%</p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm bg-white/80 backdrop-blur-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">Packet Loss</p>
                    <p className="text-2xl font-bold text-red-600">{slice?.packetLossRate || 'N/A'}%</p>
                  </div>
                  <div className="p-2 bg-red-100 rounded-lg">
                    <TrendingUp className="w-5 h-5 text-red-600" />
                  </div>
                </div>
                <Progress value={slice?.packetLossRate || 0} className="mt-2 h-2" />
                <p className="text-xs text-slate-500 mt-1">Target: ≤{slice?.packetLossRate || 'N/A'}%</p>
              </CardContent>
            </Card>
      </div>

          {/* Enhanced Slice Information Card */}
          <Card className="border-0 shadow-sm bg-white/80 backdrop-blur-sm">
            <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-blue-100">
              <CardTitle className="flex items-center gap-2 text-slate-800">
                <Signal className="w-5 h-5 text-blue-600" />
                Slice Configuration
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="w-4 h-4 text-slate-400 cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Network slice configuration parameters</p>
                  </TooltipContent>
                </Tooltip>
              </CardTitle>
          </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Basic Information */}
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      Basic Information
                    </h3>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                        <span className="text-sm font-medium text-slate-600">Slice Name</span>
                        <div className="flex items-center gap-2">
                          <Gamepad2 className="w-4 h-4 text-blue-600" />
                          <span className="text-sm font-semibold text-slate-800">{slice?.name || 'N/A'}</span>
                        </div>
                      </div>

                      <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                        <span className="text-sm font-medium text-slate-600">Service Type (SST)</span>
                        <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                          Type {slice?.sliceServiceType || 'N/A'} - {slice?.trafficProfile || 'eMBB'}
                        </Badge>
                      </div>

                      <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                        <span className="text-sm font-medium text-slate-600">Priority Level</span>
                        <Badge className="bg-red-100 text-red-800 border-red-200">
                          <AlertTriangle className="w-3 h-3 mr-1" />
                          {slice?.priority || 'N/A'}
                        </Badge>
                      </div>

                      <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                        <span className="text-sm font-medium text-slate-600">Isolation Level</span>
                        <Badge className="bg-indigo-100 text-indigo-800 border-indigo-200">{slice?.isolation || 'N/A'}</Badge>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Technical Parameters */}
                <div className="space-y-6">
              <div>
                    <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      Technical Parameters
                    </h3>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                        <span className="text-sm font-medium text-slate-600">Traffic Profile</span>
                        <Badge className="bg-purple-100 text-purple-800 border-purple-200">{slice?.trafficProfile || 'N/A'}</Badge>
                      </div>

                      <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                        <span className="text-sm font-medium text-slate-600">Scheduler Type</span>
                        <Badge variant="outline" className="bg-teal-50 text-teal-700 border-teal-200">
                          {slice?.scheduler || 'N/A'}
                        </Badge>
                      </div>

                      <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                        <span className="text-sm font-medium text-slate-600">GBR / MBR</span>
                        <span className="text-sm font-mono text-slate-800">
                          {slice?.gbrKbps?.toLocaleString() || 'N/A'} / {slice?.mbrKbps?.toLocaleString() || 'N/A'} Kbps
                        </span>
                      </div>

                      <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                        <span className="text-sm font-medium text-slate-600">Charging Policy</span>
                        <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                          {slice?.chargingPolicy || 'N/A'}
                        </Badge>
                      </div>

                      <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                        <span className="text-sm font-medium text-slate-600">User Count</span>
                        <span className="text-sm font-mono text-slate-800">
                          {slice?.userCount && slice.userCount > 0 ? slice.userCount.toLocaleString() : 'Not set'}
                        </span>
                      </div>

                      <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                        <span className="text-sm font-medium text-slate-600">Application Type</span>
                        <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
                          {slice?.applicationType ? slice.applicationType.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()) : 'Not set'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <Separator className="my-6" />

              {/* Coverage */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div>
                  <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                    <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                    Coverage Areas
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {slice?.coverageAreas && slice.coverageAreas.length > 0 ? (
                      slice.coverageAreas.map((area, index) => (
                        <Badge key={index} variant="outline" className="bg-green-50 text-green-700 border-green-200 px-3 py-1">
                          <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                          {area}
                        </Badge>
                      ))
                    ) : (
                      <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200 px-3 py-1">
                        No coverage areas defined
                      </Badge>
                    )}
                  </div>
                </div>


              </div>

              <Separator className="my-6" />

              {/* Timestamps */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
                  <Clock className="w-4 h-4 text-green-600" />
                  <div>
                    <p className="text-sm font-medium text-green-800">Created</p>
                    <p className="text-sm text-green-700">{formatDate(slice?.createdAt || '')}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <Clock className="w-4 h-4 text-blue-600" />
              <div>
                    <p className="text-sm font-medium text-blue-800">Last Updated</p>
                    <p className="text-sm text-blue-700">{formatDate(slice?.updatedAt || '')}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Enhanced SLA Profile Card */}
          <Card className="border-0 shadow-sm bg-white/80 backdrop-blur-sm">
            <CardHeader className="bg-gradient-to-r from-emerald-50 to-teal-50 border-b border-emerald-100">
              <CardTitle className="flex items-center justify-between text-slate-800">
                <div className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-emerald-600" />
                  SLA Profile & Objectives
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="w-4 h-4 text-slate-400 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Service Level Agreement configuration and metrics</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                {/* onNavigateToSLA prop'unu doğrudan kullanın */}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleNavigateToSLA} // handleNavigateToSLA'yı doğrudan çağırın
                      className="text-slate-600 hover:text-slate-800 hover:bg-slate-100 border-slate-200 bg-transparent"
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      View Details
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>View detailed SLA profile and objectives</p>
                  </TooltipContent>
                </Tooltip>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <div className="text-sm font-medium text-slate-600">Profile ID</div>
                  <div className="font-mono text-xs bg-slate-100 p-3 rounded-lg border break-all">
                    {slaProfile?.id || 'N/A'}
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-sm font-medium text-slate-600 flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    Created At
                  </div>
                  <div className="text-sm text-slate-800 bg-green-50 p-3 rounded-lg border border-green-200">
                    {formatDate(slaProfile?.createdAt || '')}
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-sm font-medium text-slate-600 flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    Updated At
                  </div>
                  <div className="text-sm text-slate-800 bg-blue-50 p-3 rounded-lg border border-blue-200">
                    {formatDate(slaProfile?.updatedAt || '')}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  // SLA Profile Sayfası İçeriği
  const SLAProfileView = () => {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50/30 to-teal-50/30">
        {/* Enhanced Header */}
        <div className="bg-white border-b shadow-sm">
          <div className="max-w-7xl mx-auto">
            {/* Breadcrumb Navigation */}
            <div className="px-6 py-3 border-b border-slate-100">
              <nav className="flex items-center space-x-2 text-sm">
                <Home className="w-4 h-4 text-slate-400" />
                {breadcrumb?.map((item, index) => (
                  <div key={index} className="flex items-center">
                    <ChevronRight className="w-4 h-4 text-slate-400 mx-2" />
                    <span className={index === breadcrumb.length - 1 ? "text-slate-900 font-medium" : "text-slate-500"}>
                      {item}
                    </span>
                  </div>
                ))}
              </nav>
            </div>

            {/* Main Header */}
            <div className="px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {/* onBack prop'unu doğrudan kullanın */}
                  <Button variant="ghost" size="sm" className="text-slate-600 hover:bg-slate-100" onClick={handleBackToSlice}>
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to {slice?.name || 'Slice'}
                  </Button>
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-emerald-100 rounded-lg">
                      <Target className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                      <h1 className="text-2xl font-bold text-slate-900">SLA Profile & Objectives</h1>
                      <p className="text-sm text-slate-600">Service Level Agreement Configuration</p>
                    </div>
                  </div>
                </div>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Info className="w-4 h-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>View SLA documentation</p>
                  </TooltipContent>
                </Tooltip>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto p-6 space-y-6">
          {/* Profile Information Card */}
          <Card className="border-0 shadow-sm bg-white/80 backdrop-blur-sm">
            <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-blue-100">
              <CardTitle className="flex items-center gap-2 text-slate-800">
                <Database className="w-5 h-5 text-blue-600" />
                Profile Information
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="w-4 h-4 text-slate-400 cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>SLA profile identification and metadata</p>
                  </TooltipContent>
                </Tooltip>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-3">
                  <div className="text-sm font-medium text-slate-600">Profile ID</div>
                  <div className="font-mono text-xs bg-slate-100 p-3 rounded-lg border break-all">
                    {slaProfile?.id || 'N/A'}
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="text-sm font-medium text-slate-600 flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    Created At
                  </div>
                  <div className="text-sm text-slate-800 bg-green-50 p-3 rounded-lg border border-green-200">
                    {formatDate(slaProfile?.createdAt || '')}
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="text-sm font-medium text-slate-600 flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    Updated At
                  </div>
                  <div className="text-sm text-slate-800 bg-blue-50 p-3 rounded-lg border border-blue-200">
                    {formatDate(slaProfile?.updatedAt || '')}
                  </div>
              </div>
            </div>
          </CardContent>
        </Card>

          {/* SLA Objectives Card */}
          <Card className="border-0 shadow-sm bg-white/80 backdrop-blur-sm">
            <CardHeader className="bg-gradient-to-r from-emerald-50 to-teal-50 border-b border-emerald-100">
              <CardTitle className="flex items-center gap-2 text-slate-800">
                <Target className="w-5 h-5 text-emerald-600" />
                SLA Objectives & Performance Metrics
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="w-4 h-4 text-slate-400 cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Key performance indicators and their target values</p>
                  </TooltipContent>
                </Tooltip>
              </CardTitle>
          </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-6">
                {slaObjectives.length > 0 ? (
                  slaObjectives.map((objective) => {
                    const metricName = objective.metricName?.toLowerCase()
                    const isLatency = metricName?.includes('latency')
                    const isJitter = metricName?.includes('jitter')
                    const isPacketLoss = metricName?.includes('packet') || metricName?.includes('loss')
                    
                    let bgColor, iconColor, textColor, borderColor, icon, description
                    
                    if (isLatency) {
                      bgColor = "bg-orange-50"
                      iconColor = "text-orange-600"
                      textColor = "text-orange-600"
                      borderColor = "border-orange-200"
                      icon = <Zap className="w-5 h-5 text-orange-600" />
                      description = "Network response time"
                    } else if (isJitter) {
                      bgColor = "bg-blue-50"
                      iconColor = "text-blue-600"
                      textColor = "text-blue-600"
                      borderColor = "border-blue-200"
                      icon = <Wifi className="w-5 h-5 text-blue-600" />
                      description = "Latency variation"
                    } else if (isPacketLoss) {
                      bgColor = "bg-red-50"
                      iconColor = "text-red-600"
                      textColor = "text-red-600"
                      borderColor = "border-red-200"
                      icon = <AlertCircle className="w-5 h-5 text-red-600" />
                      description = "Data transmission reliability"
                    } else {
                      bgColor = "bg-gray-50"
                      iconColor = "text-gray-600"
                      textColor = "text-gray-600"
                      borderColor = "border-gray-200"
                      icon = <Target className="w-5 h-5 text-gray-600" />
                      description = "Performance metric"
                    }
                    
                    // Mock performance percentage
                    const performance = Math.floor(Math.random() * 20) + 80
                    
                    return (
                      <div key={objective.id} className={`p-4 ${bgColor} rounded-lg border ${borderColor}`}>
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className={`p-2 ${bgColor.replace('50', '100')} rounded-lg`}>
                              {icon}
              </div>
              <div>
                              <h3 className="font-semibold text-slate-800">{objective.metricName}</h3>
                              <p className="text-sm text-slate-600">{description}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className={`text-2xl font-bold ${textColor}`}>{objective.targetValue}{objective.unit}</div>
                            <Badge variant="outline" className={`${bgColor} ${textColor.replace('600', '700')} ${borderColor} mt-1`}>
                              Target Value
                            </Badge>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                          <div>
                            <span className="text-slate-600">Unit:</span>
                            <span className="ml-2 font-medium">{objective.unit}</span>
              </div>
              <div>
                            <span className="text-slate-600">Measurement Interval:</span>
                            <span className="ml-2 font-medium">{formatInterval(objective.measurementInterval)}</span>
              </div>
              <div>
                            <span className="text-slate-600">Created:</span>
                            <span className="ml-2 font-medium">{formatDate(objective.createdAt)}</span>
              </div>
            </div>
                        <Progress value={performance} className="mt-3 h-2" />
                        <p className="text-xs text-slate-500 mt-1">Current performance: {performance}% of target</p>
      </div>
                    )
                  })
                ) : (
                  <div className="p-8 text-center bg-slate-50 rounded-lg border">
                    <Target className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-slate-800 mb-2">No SLA Objectives</h3>
                    <p className="text-slate-600">No performance metrics are defined for this slice.</p>
                  </div>
            )}
          </div>
            </CardContent>
          </Card>

          {/* Resource Profile Card */}
          <Card className="border-0 shadow-sm bg-white/80 backdrop-blur-sm">
            <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50 border-b border-purple-100">
              <CardTitle className="flex items-center gap-2 text-slate-800">
                <Database className="w-5 h-5 text-purple-600" />
                Resource Profile & NF Capacities
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="w-4 h-4 text-slate-400 cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Network function resource allocation and capacity planning</p>
                  </TooltipContent>
                </Tooltip>
              </CardTitle>
        </CardHeader>
            <CardContent className="p-12">
              <div className="text-center space-y-4">
                <div className="w-20 h-20 mx-auto bg-slate-100 rounded-full flex items-center justify-center">
                  <Database className="w-10 h-10 text-slate-400" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-slate-800 mb-2">No Resource Profile Configured</h3>
                  <p className="text-slate-600 max-w-md mx-auto mb-4">
                    This network slice does not have an associated resource profile. Resource profiles define compute,
                    storage, and network function capacities.
                  </p>
                  <Button variant="outline" className="mt-2 bg-transparent">
                    Configure Resource Profile
                  </Button>
                </div>
              </div>
        </CardContent>
      </Card>
        </div>
    </div>
  )
}

  // Ana render fonksiyonu
  return (
    <TooltipProvider>
      {currentView === "sla" ? <SLAProfileView /> : <CloudGamingSliceView />}
    </TooltipProvider>
  )
}