import React, { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card"
import { Button } from "./ui/button"
import { Badge } from "./ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "./ui/dialog"
import { Label } from "./ui/label"
import { Switch } from "./ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table"
import { SlaProfileDto, NetworkSliceDto, SlaProfileStatus, SLAProfileCategory, SlaObjectiveDto } from "../types/api"
import { Shield, Zap, Activity, Smartphone, Lock, Car, Radio, Leaf, Target, Clock, TrendingUp, AlertTriangle } from "lucide-react"
import { slaObjectivesApi } from "../api/slaProfiles"

interface ProfileSelectorProps {
  isOpen: boolean
  onClose: () => void
  onSelect: (profile: SlaProfileDto) => void
  profiles: SlaProfileDto[]
  currentProfile: SlaProfileDto | null
  affectedSlices: NetworkSliceDto[]
  title?: string
  message?: string
}

export function ProfileSelector({
  isOpen,
  onClose,
  onSelect,
  profiles,
  currentProfile,
  affectedSlices,
  title = "Select New SLA Profile",
  message = "Choose a new SLA profile for the affected slices:"
}: ProfileSelectorProps) {
  const [selectedProfileId, setSelectedProfileId] = useState<string>("")
  const [showComparison, setShowComparison] = useState(false)
  const [currentProfileObjectives, setCurrentProfileObjectives] = useState<SlaObjectiveDto[]>([])
  const [selectedProfileObjectives, setSelectedProfileObjectives] = useState<SlaObjectiveDto[]>([])
  const [loadingObjectives, setLoadingObjectives] = useState(false)
  const [objectivesError, setObjectivesError] = useState<string | null>(null)
  const [profileObjectivesCounts, setProfileObjectivesCounts] = useState<Record<string, number>>({})
  const [loadingProfileCounts, setLoadingProfileCounts] = useState(false)

  const selectedProfile = profiles.find(p => p.id === selectedProfileId)

  // Fetch objectives counts for all profiles when component mounts
  useEffect(() => {
    if (profiles.length > 0) {
      fetchProfileObjectivesCounts()
    }
  }, [profiles])

  // Fetch objectives when comparison is enabled
  useEffect(() => {
    if (showComparison && currentProfile && selectedProfile) {
      fetchObjectives()
    }
  }, [showComparison, currentProfile?.id, selectedProfile?.id])

  const fetchProfileObjectivesCounts = async () => {
    setLoadingProfileCounts(true)
    try {
      const counts: Record<string, number> = {}
      
      // Fetch objectives count for each profile
      await Promise.all(
        profiles.map(async (profile) => {
          try {
            const objectives = await slaObjectivesApi.getByProfileId(profile.id)
            counts[profile.id] = objectives.length
          } catch (error) {
            console.warn(`Failed to fetch objectives for profile ${profile.id}:`, error)
            counts[profile.id] = 0
          }
        })
      )
      
      setProfileObjectivesCounts(counts)
    } catch (error) {
      console.error('Failed to fetch profile objectives counts:', error)
    } finally {
      setLoadingProfileCounts(false)
    }
  }

  const fetchObjectives = async () => {
    if (!currentProfile || !selectedProfile) return

    setLoadingObjectives(true)
    setObjectivesError(null)
    try {
      const [currentObjectives, selectedObjectives] = await Promise.all([
        slaObjectivesApi.getByProfileId(currentProfile.id),
        slaObjectivesApi.getByProfileId(selectedProfile.id)
      ])
      
      setCurrentProfileObjectives(currentObjectives)
      setSelectedProfileObjectives(selectedObjectives)
    } catch (error) {
      console.error('Failed to fetch objectives:', error)
      setObjectivesError('Failed to load objectives. Please try again.')
    } finally {
      setLoadingObjectives(false)
    }
  }

  const handleConfirm = () => {
    if (selectedProfile) {
      onSelect(selectedProfile)
      setSelectedProfileId("")
      setShowComparison(false)
      setCurrentProfileObjectives([])
      setSelectedProfileObjectives([])
      setObjectivesError(null)
    }
  }

  const handleClose = () => {
    setSelectedProfileId("")
    setShowComparison(false)
    setCurrentProfileObjectives([])
    setSelectedProfileObjectives([])
    setObjectivesError(null)
    onClose()
  }

  const getStatusColor = (status: SlaProfileStatus) => {
    switch (status) {
      case SlaProfileStatus.ACTIVE:
        return "bg-green-100 text-green-800 border-green-200"
      case SlaProfileStatus.INACTIVE:
        return "bg-orange-100 text-orange-800 border-orange-200"
      case SlaProfileStatus.DEPRECATED:
        return "bg-red-100 text-red-800 border-red-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const getCategoryIcon = (category: SLAProfileCategory) => {
    switch (category) {
      case SLAProfileCategory.HighPerformance:
        return <Zap className="h-4 w-4" />
      case SLAProfileCategory.Standard:
        return <Activity className="h-4 w-4" />
      case SLAProfileCategory.IoTOptimized:
        return <Smartphone className="h-4 w-4" />
      case SLAProfileCategory.MissionCritical:
        return <Shield className="h-4 w-4" />
      case SLAProfileCategory.MassiveConnectivity:
        return <Radio className="h-4 w-4" />
      case SLAProfileCategory.LatencySensitive:
        return <Zap className="h-4 w-4" />
      case SLAProfileCategory.BandwidthIntensive:
        return <Activity className="h-4 w-4" />
      case SLAProfileCategory.SecureComm:
        return <Lock className="h-4 w-4" />
      case SLAProfileCategory.Vehicular:
        return <Car className="h-4 w-4" />
      case SLAProfileCategory.RemoteControl:
        return <Radio className="h-4 w-4" />
      case SLAProfileCategory.EnergyEfficient:
        return <Leaf className="h-4 w-4" />
      default:
        return <Shield className="h-4 w-4" />
    }
  }

  const getCategoryColor = (category: SLAProfileCategory) => {
    switch (category) {
      case SLAProfileCategory.HighPerformance:
        return "bg-purple-100 text-purple-800 border-purple-200"
      case SLAProfileCategory.Standard:
        return "bg-blue-100 text-blue-800 border-blue-200"
      case SLAProfileCategory.IoTOptimized:
        return "bg-green-100 text-green-800 border-green-200"
      case SLAProfileCategory.MissionCritical:
        return "bg-red-100 text-red-800 border-red-200"
      case SLAProfileCategory.MassiveConnectivity:
        return "bg-orange-100 text-orange-800 border-orange-200"
      case SLAProfileCategory.LatencySensitive:
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
      case SLAProfileCategory.BandwidthIntensive:
        return "bg-indigo-100 text-indigo-800 border-indigo-200"
      case SLAProfileCategory.SecureComm:
        return "bg-teal-100 text-teal-800 border-teal-200"
      case SLAProfileCategory.Vehicular:
        return "bg-slate-100 text-slate-800 border-slate-200"
      case SLAProfileCategory.RemoteControl:
        return "bg-rose-100 text-rose-800 border-rose-200"
      case SLAProfileCategory.EnergyEfficient:
        return "bg-emerald-100 text-emerald-800 border-emerald-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const formatAdjustmentFrequency = (duration: string) => {
    const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/)
    if (!match) return duration
    
    const hours = parseInt(match[1] || '0')
    const minutes = parseInt(match[2] || '0')
    const seconds = parseInt(match[3] || '0')
    
    if (hours > 0) {
      return minutes > 0 ? `${hours}h ${minutes}min` : `${hours}h`
    } else if (minutes > 0) {
      return `${minutes} min`
    } else if (seconds > 0) {
      return `${seconds} sec`
    }
    return "Never"
  }

  const formatInterval = (interval: string) => {
    const match = interval.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/)
    if (!match) return interval
    
    const hours = parseInt(match[1] || '0')
    const minutes = parseInt(match[2] || '0')
    const seconds = parseInt(match[3] || '0')
    
    if (hours > 0) {
      return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`
    } else if (minutes > 0) {
      return `${minutes}m`
    } else if (seconds > 0) {
      return `${seconds}s`
    }
    return "1m"
  }

  const getMetricIcon = (metricType: string) => {
    switch (metricType) {
      case 'LATENCY':
      case 'JITTER':
      case 'ONE_WAY_DELAY':
      case 'ROUND_TRIP_TIME':
      case 'TRANSMISSION_DELAY':
        return <Clock className="h-3 w-3" />
      case 'THROUGHPUT':
      case 'BANDWIDTH':
      case 'DATA_RATE':
        return <TrendingUp className="h-3 w-3" />
      case 'AVAILABILITY':
      case 'RELIABILITY':
      case 'UPTIME':
        return <Target className="h-3 w-3" />
      case 'FAILURE_RATE':
      case 'PACKET_LOSS_RATE':
        return <AlertTriangle className="h-3 w-3" />
      default:
        return <Activity className="h-3 w-3" />
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{message}</DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Affected Slices Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Affected Slices ({affectedSlices.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {affectedSlices.map(slice => (
                  <div key={slice.id} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                    <span className="font-medium">{slice.name}</span>
                    <Badge variant="outline">{slice.status}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          
          {/* Available Profiles */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Available SLA Profiles</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {profiles.map(profile => (
                  <div 
                    key={profile.id} 
                    className={`p-3 border rounded cursor-pointer hover:bg-gray-50 transition-colors ${
                      selectedProfileId === profile.id ? 'border-blue-500 bg-blue-50' : ''
                    }`}
                    onClick={() => setSelectedProfileId(profile.id)}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex items-center space-x-2">
                        <input
                          type="radio"
                          name="profile-selection"
                          value={profile.id}
                          checked={selectedProfileId === profile.id}
                          onChange={() => setSelectedProfileId(profile.id)}
                          className="h-4 w-4 text-blue-600"
                        />
                        <div>
                          <div className="font-medium">{profile.name}</div>
                          <div className="text-sm text-gray-500">{profile.category}</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge className={getStatusColor(profile.status)}>
                          {profile.status}
                        </Badge>
                      </div>
                    </div>
                    
                    {/* Profile Details */}
                    <div className="mt-2 ml-6 text-sm text-gray-600 space-y-1">
                      <div className="flex items-center gap-2">
                        <Target className="h-3 w-3 text-gray-400" />
                        <span>
                          Objectives: {
                            loadingProfileCounts ? (
                              <span className="inline-block w-4 h-3 bg-gray-200 rounded animate-pulse"></span>
                            ) : (
                              profileObjectivesCounts[profile.id] ?? 0
                            )
                          }
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-3 w-3 text-gray-400" />
                        <span>Adjustment: {formatAdjustmentFrequency(profile.adjustmentFrequency)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Shield className="h-3 w-3 text-gray-400" />
                        <span>Category: {profile.category}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          
          {/* Comparison Toggle */}
          {selectedProfile && currentProfile && (
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <Switch 
                    checked={showComparison} 
                    onCheckedChange={setShowComparison} 
                  />
                  <Label className="text-blue-800 font-medium">Show detailed comparison</Label>
                </div>
                {loadingObjectives && (
                  <div className="flex items-center space-x-2 text-sm text-blue-600">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
                    Loading objectives...
                  </div>
                )}
              </div>
              <div className="text-sm text-blue-700">
                Compare {currentProfile.name} with {selectedProfile.name} including:
                <ul className="list-disc list-inside mt-1 ml-2 space-y-1">
                  <li>Profile properties and settings</li>
                  <li>Detailed SLA objectives comparison</li>
                  <li>Impact analysis of the change</li>
                </ul>
              </div>
            </div>
          )}
          
          {/* Enhanced Comparison Table */}
          {showComparison && selectedProfile && currentProfile && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Target className="h-4 w-4" />
                  Detailed Profile Comparison
                  {loadingObjectives && (
                    <div className="flex items-center gap-2 text-sm text-blue-600 font-normal">
                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-500"></div>
                      Preparing comparison...
                    </div>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loadingObjectives ? (
                  <div className="space-y-6">
                    {/* Skeleton loader for profile information */}
                    <div>
                      <div className="h-4 bg-gray-200 rounded w-32 mb-3 animate-pulse"></div>
                      <div className="space-y-2">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <div key={i} className="h-8 bg-gray-200 rounded animate-pulse"></div>
                        ))}
                      </div>
                    </div>
                    {/* Skeleton loader for objectives */}
                    <div>
                      <div className="h-4 bg-gray-200 rounded w-48 mb-3 animate-pulse"></div>
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {[1, 2].map((col) => (
                          <div key={col} className="border rounded-lg p-4">
                            <div className="h-4 bg-gray-200 rounded w-24 mb-3 animate-pulse"></div>
                            <div className="space-y-2">
                              {[1, 2, 3].map((i) => (
                                <div key={i} className="h-16 bg-gray-200 rounded animate-pulse"></div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Basic Profile Information */}
                    <div>
                      <h4 className="font-medium text-sm text-gray-700 mb-3">Profile Information</h4>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-1/3">Property</TableHead>
                            <TableHead className="w-1/3">Current Profile</TableHead>
                            <TableHead className="w-1/3">New Profile</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          <TableRow>
                            <TableCell className="font-medium">Name</TableCell>
                            <TableCell>{currentProfile.name}</TableCell>
                            <TableCell>{selectedProfile.name}</TableCell>
                          </TableRow>
                          <TableRow>
                            <TableCell className="font-medium">Category</TableCell>
                            <TableCell>
                              <Badge className={getCategoryColor(currentProfile.category)}>
                                <div className="flex items-center space-x-1">
                                  {getCategoryIcon(currentProfile.category)}
                                  <span>{currentProfile.category}</span>
                                </div>
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge className={getCategoryColor(selectedProfile.category)}>
                                <div className="flex items-center space-x-1">
                                  {getCategoryIcon(selectedProfile.category)}
                                  <span>{selectedProfile.category}</span>
                                </div>
                              </Badge>
                            </TableCell>
                          </TableRow>
                          <TableRow>
                            <TableCell className="font-medium">Status</TableCell>
                            <TableCell>
                              <Badge className={getStatusColor(currentProfile.status)}>
                                {currentProfile.status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge className={getStatusColor(selectedProfile.status)}>
                                {selectedProfile.status}
                              </Badge>
                            </TableCell>
                          </TableRow>
                          <TableRow>
                            <TableCell className="font-medium">Objectives Count</TableCell>
                            <TableCell>{currentProfileObjectives.length}</TableCell>
                            <TableCell>{selectedProfileObjectives.length}</TableCell>
                          </TableRow>
                          <TableRow>
                            <TableCell className="font-medium">Adjustment Frequency</TableCell>
                            <TableCell>{formatAdjustmentFrequency(currentProfile.adjustmentFrequency)}</TableCell>
                            <TableCell>{formatAdjustmentFrequency(selectedProfile.adjustmentFrequency)}</TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </div>

                    {/* Objectives Comparison */}
                    <div>
                      <h4 className="font-medium text-sm text-gray-700 mb-3">SLA Objectives Comparison</h4>
                      
                      {loadingObjectives ? (
                        <div className="text-center py-8 text-gray-500">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2"></div>
                          Loading objectives...
                        </div>
                      ) : objectivesError ? (
                        <div className="text-center py-8">
                          <div className="text-red-500 mb-4">
                            <AlertTriangle className="h-8 w-8 mx-auto mb-2" />
                            {objectivesError}
                          </div>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={fetchObjectives}
                            className="text-blue-600 border-blue-200 hover:bg-blue-50"
                          >
                            Retry Loading Objectives
                          </Button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          {/* Current Profile Objectives */}
                          <div className="border rounded-lg p-4">
                            <h5 className="font-medium text-sm text-gray-700 mb-3 flex items-center gap-2">
                              <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                              Current Profile: {currentProfile.name}
                            </h5>
                            {currentProfileObjectives.length === 0 ? (
                              <div className="text-gray-500 text-sm py-4 text-center">No objectives defined</div>
                            ) : (
                              <div className="space-y-2">
                                {currentProfileObjectives.map((objective, index) => (
                                  <div key={objective.id} className="p-2 bg-gray-50 rounded text-sm">
                                    <div className="flex items-center gap-2 mb-1">
                                      {getMetricIcon(objective.metricType)}
                                      <span className="font-medium">{objective.metricName}</span>
                                    </div>
                                    <div className="text-gray-600">
                                      Target: {objective.targetValue} {objective.unit}
                                    </div>
                                    <div className="text-gray-500 text-xs">
                                      Interval: {formatInterval(objective.measurementInterval)}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Selected Profile Objectives */}
                          <div className="border rounded-lg p-4">
                            <h5 className="font-medium text-sm text-gray-700 mb-3 flex items-center gap-2">
                              <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                              New Profile: {selectedProfile.name}
                            </h5>
                            {selectedProfileObjectives.length === 0 ? (
                              <div className="text-gray-500 text-sm py-4 text-center">No objectives defined</div>
                            ) : (
                              <div className="space-y-2">
                                {selectedProfileObjectives.map((objective, index) => (
                                  <div key={objective.id} className="p-2 bg-green-50 rounded text-sm">
                                    <div className="flex items-center gap-2 mb-1">
                                      {getMetricIcon(objective.metricType)}
                                      <span className="font-medium">{objective.metricName}</span>
                                    </div>
                                    <div className="text-gray-600">
                                      Target: {objective.targetValue} {objective.unit}
                                    </div>
                                    <div className="text-gray-500 text-xs">
                                      Interval: {formatInterval(objective.measurementInterval)}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Summary and Impact Analysis */}
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <h4 className="font-medium text-sm text-blue-800 mb-2">Impact Analysis</h4>
                      <div className="text-sm text-blue-700 space-y-1">
                        <div>• Moving from {currentProfileObjectives.length} to {selectedProfileObjectives.length} objectives</div>
                        <div>• Category change: {currentProfile.category} → {selectedProfile.category}</div>
                        <div>• Adjustment frequency: {formatAdjustmentFrequency(currentProfile.adjustmentFrequency)} → {formatAdjustmentFrequency(selectedProfile.adjustmentFrequency)}</div>
                      </div>
                    </div>

                    {/* Key Differences Summary */}
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                      <h4 className="font-medium text-sm text-amber-800 mb-3 flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4" />
                        Key Differences Summary
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h5 className="font-medium text-xs text-amber-700 mb-2 uppercase tracking-wide">Current Profile</h5>
                          <div className="space-y-1 text-sm text-amber-700">
                            <div>• {currentProfile.category} category</div>
                            <div>• {currentProfileObjectives.length} objectives</div>
                            <div>• {formatAdjustmentFrequency(currentProfile.adjustmentFrequency)} adjustments</div>
                          </div>
                        </div>
                        <div>
                          <h5 className="font-medium text-xs text-amber-700 mb-2 uppercase tracking-wide">New Profile</h5>
                          <div className="space-y-1 text-sm text-amber-700">
                            <div>• {selectedProfile.category} category</div>
                            <div>• {selectedProfileObjectives.length} objectives</div>
                            <div>• {formatAdjustmentFrequency(selectedProfile.adjustmentFrequency)} adjustments</div>
                          </div>
                        </div>
                      </div>
                      {currentProfile.category !== selectedProfile.category && (
                        <div className="mt-3 p-2 bg-amber-100 rounded text-xs text-amber-800">
                          <strong>Note:</strong> Category change from {currentProfile.category} to {selectedProfile.category} may affect performance characteristics and resource allocation.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button 
            onClick={handleConfirm}
            disabled={!selectedProfileId}
          >
            Assign to Selected Profile
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
} 