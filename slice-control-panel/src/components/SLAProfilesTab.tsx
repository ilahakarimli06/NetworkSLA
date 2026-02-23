"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card"
import { Button } from "./ui/button"
import { Badge } from "./ui/badge"
import { Input } from "./ui/input"
import { Label } from "./ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select"
import { Textarea } from "./ui/textarea"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "./ui/alert-dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table"
import { useToast } from "./ui/use-toast"
import { slaProfilesApi } from "../api/slaProfiles"
import { SlaProfileStatus, SLAProfileCategory } from "../types/api"
import type { SlaProfileDto, CreateSlaProfileDto } from "../types/api"
import { Plus, Edit, Trash2, Shield, Zap, Activity, Smartphone, Filter, AlertCircle, CheckCircle, Clock } from "lucide-react"
import { CreateProfileForm } from "./forms/CreateProfileForm"
import { useLanguage } from "@/contexts/LanguageContext"

export default function SLAProfilesTab() {
  const { t } = useLanguage()
  const [profiles, setProfiles] = useState<SlaProfileDto[]>([])
  const [profileUsage, setProfileUsage] = useState<Record<string, number>>({})
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingProfile, setEditingProfile] = useState<SlaProfileDto | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [statusFilter, setStatusFilter] = useState<SlaProfileStatus | "all">("all")
  const { toast } = useToast()



  // Load profiles on component mount
  useEffect(() => {
    loadProfiles()
  }, [])

  // Test function to add a deprecated profile for testing
  const addTestDeprecatedProfile = () => {
    const testProfile: SlaProfileDto = {
      id: "test-deprecated-id",
      name: "Test Deprecated Profile",
      category: SLAProfileCategory.Standard,
      status: SlaProfileStatus.DEPRECATED,
      adjustmentFrequency: "PT5M",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      objectives: [
        {
          id: "test-obj-1",
          slaProfileId: "test-deprecated-id",
          metricName: "Latency",
          targetValue: 10,
          unit: "ms",
          measurementInterval: "PT1M",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      ]
    }
    setProfiles(prev => [...prev, testProfile])
    setProfileUsage(prev => ({ ...prev, [testProfile.id]: 3 }))
  }

  const loadProfiles = async () => {
    try {
      setIsLoading(true)
      const data = await slaProfilesApi.getAll()
      
      // Debug: Log profile statuses
      console.log("Loaded profiles:", data.map(p => ({ name: p.name, status: p.status })))
      
      setProfiles(data)
      
      // Load usage data for each profile
      const usageData: Record<string, number> = {}
      await Promise.all(
        data.map(async (profile) => {
          try {
            const slices = await slaProfilesApi.getSlicesByProfileId(profile.id)
            usageData[profile.id] = slices.length
          } catch (error) {
            // If we can't get usage data, default to 0
            usageData[profile.id] = 0
          }
        })
      )
      setProfileUsage(usageData)
    } catch (error) {
      toast({
        title: t('toast.error'),
        description: t('slaProfiles.loadError') || 'Failed to load SLA profiles. Please try again.',
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const loadProfilesByStatus = async (status: SlaProfileStatus) => {
    try {
      setIsLoading(true)
      const data = await slaProfilesApi.getByStatus(status)
      setProfiles(data)
      
      // Load usage data for each profile
      const usageData: Record<string, number> = {}
      await Promise.all(
        data.map(async (profile) => {
          try {
            const slices = await slaProfilesApi.getSlicesByProfileId(profile.id)
            usageData[profile.id] = slices.length
          } catch (error) {
            // If we can't get usage data, default to 0
            usageData[profile.id] = 0
          }
        })
      )
      setProfileUsage(usageData)
    } catch (error) {
      toast({
        title: t('toast.error'),
        description: t('slaProfiles.loadError') || 'Failed to load profiles by status. Please try again.',
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleStatusFilterChange = (value: string) => {
    setStatusFilter(value as SlaProfileStatus | "all")
    if (value === "all") {
      loadProfiles()
    } else {
      loadProfilesByStatus(value as SlaProfileStatus)
    }
  }

  const getStatusIcon = (status: SlaProfileStatus) => {
    switch (status) {
      case SlaProfileStatus.ACTIVE:
        return <CheckCircle className="h-4 w-4" />
      case SlaProfileStatus.INACTIVE:
        return <Clock className="h-4 w-4" />
      case SlaProfileStatus.DEPRECATED:
        return <AlertCircle className="h-4 w-4" />
      default:
        return <Shield className="h-4 w-4" />
    }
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
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }


  const resetForm = () => {
    setEditingProfile(null)
  }

  const handleEdit = (profile: SlaProfileDto) => {
    setEditingProfile(profile)
    setIsCreateDialogOpen(true)
  }

  const handleDelete = async (id: string) => {
    try {
      await slaProfilesApi.delete(id)
      toast({
        title: t('toast.success'),
        description: t('slices.delete.success').replace('Network slice','SLA profile'),
      })
      loadProfiles()
    } catch (error) {
      toast({
        title: t('toast.error'),
        description: 'Failed to delete SLA profile. Please try again.',
        variant: "destructive",
      })
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  const getQualityMetrics = (category: SLAProfileCategory) => {
    switch (category) {
      case SLAProfileCategory.HighPerformance:
        return {
          availability: "99.99%",
          packetLoss: "0.001%",
          jitter: "0.5ms"
        }
      case SLAProfileCategory.Standard:
        return {
          availability: "99.9%",
          packetLoss: "0.01%",
          jitter: "2ms"
        }
      case SLAProfileCategory.IoTOptimized:
        return {
          availability: "99.5%",
          packetLoss: "0.1%",
          jitter: "10ms"
        }
      case SLAProfileCategory.MissionCritical:
        return {
          availability: "99.999%",
          packetLoss: "0.0001%",
          jitter: "0.1ms"
        }
      case SLAProfileCategory.LatencySensitive:
        return {
          availability: "99.95%",
          packetLoss: "0.005%",
          jitter: "1ms"
        }
      default:
        return {
          availability: "99.9%",
          packetLoss: "0.01%",
          jitter: "2ms"
        }
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <div>
            <CardTitle className="text-2xl font-bold">{t('sidebar.slaProfiles')}</CardTitle>
            <p className="text-muted-foreground">
              Manage SLA profiles with status tracking and objectives
            </p>
          </div>
          <div className="flex space-x-2">
            <Select value={statusFilter} onValueChange={handleStatusFilterChange}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder={t('slaProfiles.filterByStatus')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value={SlaProfileStatus.ACTIVE}>Active</SelectItem>
                <SelectItem value={SlaProfileStatus.INACTIVE}>Inactive</SelectItem>
                <SelectItem value={SlaProfileStatus.DEPRECATED}>Deprecated</SelectItem>
              </SelectContent>
            </Select>
            <Button 
              variant="outline" 
              onClick={addTestDeprecatedProfile}
              className="text-orange-600 border-orange-200 hover:bg-orange-50"
            >
              Add Test Deprecated
            </Button>
            <Dialog open={isCreateDialogOpen} onOpenChange={(open) => {
              setIsCreateDialogOpen(open);
              if (!open) {
                resetForm(); // Clear editingProfile when dialog closes
              }
            }}>
              <DialogTrigger asChild>
                <Button onClick={resetForm}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Profile
            </Button>
          </DialogTrigger>
              <DialogContent className="max-w-[1100px] max-h-[95vh] overflow-y-auto">
            <DialogHeader>
                  <DialogTitle>
                    {editingProfile ? "Edit SLA Profile" : "Create New SLA Profile"}
                  </DialogTitle>
            </DialogHeader>
            <CreateProfileForm
              profile={editingProfile}
              onSuccess={() => {
                setIsCreateDialogOpen(false)
                loadProfiles()
                resetForm()
              }}
              onCancel={() => {
                setIsCreateDialogOpen(false)
                resetForm()
              }}
            />
          </DialogContent>
        </Dialog>
      </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">Loading...</div>
          ) : (
          <Table>
            <TableHeader>
              <TableRow>
                 <TableHead className="w-[250px]">{t('slaProfiles.table.profile')}</TableHead>
                 <TableHead>{t('slaProfiles.table.category')}</TableHead>
                 <TableHead className="w-[200px]">{t('slaProfiles.table.objectives')}</TableHead>
                 <TableHead className="w-[180px]">{t('slaProfiles.table.adjustmentFrequency')}</TableHead>
                 <TableHead>{t('slaProfiles.table.usage')}</TableHead>
                 <TableHead>{t('slaProfiles.table.status')}</TableHead>
                 <TableHead className="text-right">{t('resourceProfiles.table.actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {profiles.map((profile) => (
                <TableRow key={profile.id}>
                    {/* Profile Detail */}
                  <TableCell>
                      <div className="space-y-1">
                        <div className="font-medium text-sm">{profile.name}</div>
                        <div className="text-xs text-gray-500" title={profile.id}>ID: {profile.id.substring(0, 8)}...</div>
                        <div className="text-xs text-gray-400">Created: {formatDate(profile.createdAt)}</div>
                    </div>
                  </TableCell>
                    
                    {/* Category */}
                  <TableCell>
                    <Badge className={getCategoryColor(profile.category)}>
                      <div className="flex items-center space-x-1">
                        {getCategoryIcon(profile.category)}
                          <span className="text-xs">{profile.category}</span>
                        </div>
                      </Badge>
                    </TableCell>
                    
                    {/* Performance Requirements */}
                    <TableCell>
                      <div className="space-y-1">
                        {profile.objectives && profile.objectives.length > 0 ? (
                          <div className="text-xs space-y-1">
                            {profile.objectives.slice(0, 2).map((objective, index) => (
                              <div key={index} className="flex items-center space-x-1">
                                <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                                <span className="truncate">
                                  {objective.metricName}: {objective.targetValue}{objective.unit}
                                </span>
                              </div>
                            ))}
                            {profile.objectives.length > 2 && (
                              <div className="text-gray-500 text-xs">
                                +{profile.objectives.length - 2} more objectives
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="text-xs space-y-1 text-gray-400">
                            <div className="flex items-center space-x-1">
                              <span className="w-2 h-2 bg-gray-400 rounded-full"></span>
                              <span>Max Latency: 1ms</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <span className="w-2 h-2 bg-gray-400 rounded-full"></span>
                              <span>Min Throughput: 1000 Mbps</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <span className="w-2 h-2 bg-gray-400 rounded-full"></span>
                              <span>Reliability: 99.999%</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </TableCell>
                    
                    {/* Quality Metrics */}
                    <TableCell>
                      {(() => {
                        const metrics = getQualityMetrics(profile.category)
                        return (
                          <div className="text-xs space-y-1">
                            <div>Availability: {metrics.availability}</div>
                            <div>Packet Loss: {metrics.packetLoss}</div>
                            <div>Jitter: {metrics.jitter}</div>
                          </div>
                        )
                      })()}
                    </TableCell>
                    
                    {/* Usage */}
                    <TableCell>
                      <div className="text-center">
                        <div className="text-lg font-semibold text-blue-600">
                          {profileUsage[profile.id] || 0}
                        </div>
                        <div className="text-xs text-gray-500">{t('sidebar.networkSlices')}</div>
                      </div>
                    </TableCell>
                    
                    {/* Status */}
                    <TableCell>
                      <Badge className={`${getStatusColor(profile.status)} text-sm px-3 py-1`}>
                        <div className="flex items-center space-x-1">
                          {getStatusIcon(profile.status)}
                          <span className="text-xs">{profile.status}</span>
                      </div>
                    </Badge>
                  </TableCell>
                    
                    {/* Actions */}
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(profile)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>{t('common.delete')} SLA Profile</AlertDialogTitle>
                            <AlertDialogDescription>
                              {`Are you sure you want to delete this SLA profile "${profile.name}"? This action cannot be undone and will affect any network slices using this profile.`}
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDelete(profile.id)}
                              className="bg-red-600 hover:bg-red-700"
                            >
                              {t('common.delete')}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
                {profiles.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                      No SLA profiles found. Create your first profile to get started.
                    </TableCell>
                  </TableRow>
                )}
            </TableBody>
          </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
