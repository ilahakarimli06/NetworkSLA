"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { slaObjectivesApi, slaProfilesApi } from "../api/slaProfiles"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card"
import { Button } from "./ui/button"
import { Badge } from "./ui/badge"
import { Input } from "./ui/input"
import { Label } from "./ui/label"
// Textarea not used
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table"
// Progress not used
import { useToast } from "./ui/use-toast"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "./ui/alert-dialog"
import {
  Plus,
  Edit,
  Trash2,
  Target,
  Clock,
  TrendingUp,
  Wifi,
  AlertTriangle,
  Search,
  Filter,
  BarChart3,
  // CheckCircle, XCircle not used
  Copy,
  // Shuffle not used
  Crosshair,
  Shield,
  Star,
  Video,
  Link,
} from "lucide-react"
import { SlaObjectiveDto, MetricType, ObjectiveStatus, SlaProfileDto } from "../types/api"
import { useNavigate } from "react-router-dom"
import { useLanguage } from "@/contexts/LanguageContext"
import { getUnitOptions } from "../lib/metricUtils"

export function SLAObjectives() {
  const { t } = useLanguage()
  const [objectives, setObjectives] = useState<SlaObjectiveDto[]>([])
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingObjective, setEditingObjective] = useState<SlaObjectiveDto | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterMetric, setFilterMetric] = useState<string>("all")
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()
  const navigate = useNavigate()

  const [formData, setFormData] = useState({
    metricName: "",
    description: "",
    metricType: "",
    targetValue: "",
    unit: "",
    threshold: "",
    status: ObjectiveStatus.ACTIVE,
  })

  const [profiles, setProfiles] = useState<SlaProfileDto[]>([])
  const [selectedProfileId, setSelectedProfileId] = useState<string>("")
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [objectiveToDeleteId, setObjectiveToDeleteId] = useState<string | null>(null)

  useEffect(() => {
    setIsLoading(true)
    slaObjectivesApi.getAll()
      .then(data => {
        console.log("SLA Objectives loaded from API:", data)
        console.log("Metric types:", data.map(obj => ({ id: obj.id, metricName: obj.metricName, metricType: obj.metricType })))
        setObjectives(data || [])
      })
      .catch((error) => {
        console.error("Failed to load objectives:", error)
        toast({ 
          title: t('toast.error'), 
          description: t('errors.loadObjectives'), 
          variant: "destructive" 
        })
        setObjectives([])
      })
      .finally(() => setIsLoading(false))
  }, [])

  useEffect(() => {
    // Preload profiles for selector
    slaProfilesApi.getAll().then(setProfiles).catch(() => setProfiles([]))
  }, [])

  const getMetricIcon = (metricType: MetricType | string) => {
    switch (metricType) {
      case MetricType.LATENCY:
      case MetricType.ONE_WAY_DELAY:
      case MetricType.ROUND_TRIP_TIME:
      case MetricType.TRANSMISSION_DELAY:
      case MetricType.CONNECTION_SETUP_TIME:
        return <Clock className="h-4 w-4" />
      case MetricType.THROUGHPUT:
      case MetricType.BANDWIDTH:
      case MetricType.DATA_RATE:
        return <TrendingUp className="h-4 w-4" />
      case MetricType.AVAILABILITY:
      case MetricType.UPTIME:
        return <Wifi className="h-4 w-4" />
      case MetricType.PACKET_LOSS_RATE:
      case MetricType.BIT_ERROR_RATE:
      case MetricType.FAILURE_RATE:
      case MetricType.OUT_OF_ORDER_RATE:
        return <AlertTriangle className="h-4 w-4" />
      case MetricType.JITTER:
      case MetricType.VARIANCE:
        return <BarChart3 className="h-4 w-4" />
      case MetricType.RELIABILITY:
      case MetricType.SERVICE_STABILITY:
        return <Shield className="h-4 w-4" />
      case MetricType.DUPLICATION_RATE:
        return <Copy className="h-4 w-4" />
      case MetricType.MEASUREMENT_ACCURACY:
      case MetricType.TIMESTAMP_ACCURACY:
        return <Crosshair className="h-4 w-4" />
      case MetricType.MEAN_OPINION_SCORE:
        return <Star className="h-4 w-4" />
      case MetricType.FRAME_RATE:
        return <Video className="h-4 w-4" />
      case MetricType.SESSION_CONTINUITY:
        return <Link className="h-4 w-4" />
      default:
        return <Target className="h-4 w-4" />
    }
  }

  const getStatusColor = (status: ObjectiveStatus) => {
    switch (status) {
      case ObjectiveStatus.ACTIVE:
        return "text-green-600 bg-green-100"
      case ObjectiveStatus.INACTIVE:
        return "text-orange-600 bg-orange-100"
      case ObjectiveStatus.DEPRECATED:
        return "text-red-600 bg-red-100"
      default:
        return "text-gray-600 bg-gray-100"
    }
  }



  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validation
    if (!editingObjective && !selectedProfileId) {
      toast({
        title: t('toast.error'),
        description: 'Please select an SLA profile for this objective.',
        variant: "destructive",
      })
      return
    }
    if (!formData.metricName.trim()) {
      toast({
        title: t('toast.error'),
        description: t('validation.metricNameRequired'),
        variant: "destructive",
      })
      return
    }
    
    if (!formData.metricType) {
      toast({
        title: t('toast.error'), 
        description: t('validation.metricTypeRequired'),
        variant: "destructive",
      })
      return
    }
    
    if (!formData.targetValue || parseFloat(formData.targetValue) <= 0) {
      toast({
        title: t('toast.error'),
        description: t('validation.targetValueRequired'),
        variant: "destructive",
      })
      return
    }
    
    if (!formData.unit) {
      toast({
        title: t('toast.error'),
        description: t('validation.unitRequired'),
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)

    try {
      const objectiveData = {
        metricName: formData.metricName.trim(),
        targetValue: parseFloat(formData.targetValue),
        unit: formData.unit,
        measurementInterval: formData.threshold || "PT1M", // Use threshold as measurement interval or default
        metricType: formData.metricType as MetricType,
        status: formData.status
      }

      if (editingObjective) {
        // Update existing objective
        const updatedObjective = await slaObjectivesApi.update(editingObjective.id, objectiveData)
        setObjectives(objectives.map(obj => 
          obj.id === editingObjective.id ? updatedObjective : obj
        ))
        toast({
          title: t('toast.success'),
          description: t('objective.updated'),
        })
      } else {
        const newObjective = await slaObjectivesApi.create(selectedProfileId, objectiveData)
        setObjectives([...objectives, newObjective])
        toast({
          title: t('toast.success'),
          description: t('objective.created'),
        })
      }

      resetForm()
      setIsCreateDialogOpen(false)
    } catch (error) {
      console.error("Failed to save SLA objective:", error)
      toast({
        title: t('toast.error'),
        description: t('errors.saveObjective'),
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const resetForm = () => {
    setFormData({
      metricName: "",
      description: "",
      metricType: "",
      targetValue: "",
      unit: "",
      threshold: "",
      status: ObjectiveStatus.ACTIVE,
    })
    setEditingObjective(null)
    setSelectedProfileId("")
  }

  const handleEdit = (objective: SlaObjectiveDto) => {
    setEditingObjective(objective)
    setFormData({
      metricName: objective.metricName,
      description: "",
      metricType: objective.metricType,
      targetValue: objective.targetValue.toString(),
      unit: objective.unit,
      threshold: "",
      status: objective.status,
    })
    setIsCreateDialogOpen(true)
  }

  const openDeleteDialog = (id: string) => {
    setObjectiveToDeleteId(id)
    setIsDeleteDialogOpen(true)
  }

  const confirmDelete = async () => {
    if (!objectiveToDeleteId) return
    try {
      await slaObjectivesApi.delete(objectiveToDeleteId)
      setObjectives(objectives.filter((objective) => objective.id !== objectiveToDeleteId))
      toast({
        title: t('toast.success'),
        description: t('objective.deleted'),
      })
    } catch (error) {
      toast({
        title: t('toast.error'),
        description: t('errors.deleteObjective'),
        variant: "destructive",
      })
    } finally {
      setIsDeleteDialogOpen(false)
      setObjectiveToDeleteId(null)
    }
  }



  const filteredObjectives = objectives.filter((objective) => {
    const matchesSearch =
      objective.metricName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      objective.metricType.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesMetric = filterMetric === "all" || objective.metricType === filterMetric
    return matchesSearch && matchesMetric
  })

  const formatMetricType = (metricType: MetricType) => {
    return metricType.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())
  }

  const formatStatus = (status: ObjectiveStatus) => {
    switch (status) {
      case ObjectiveStatus.ACTIVE:
        return "Active"
      case ObjectiveStatus.INACTIVE:
        return "Inactive"
      case ObjectiveStatus.DEPRECATED:
        return "Deprecated"
      default:
        return status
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

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">SLA Objective Management</h1>
          <p className="text-gray-600 mt-2">
            Define and monitor specific performance objectives and compliance metrics
          </p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Objective
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingObjective ? "Edit" : "Create"} SLA Objective</DialogTitle>
              <DialogDescription>
                {editingObjective ? "Update the" : "Define a new"} performance objective with specific targets and compliance requirements.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6">
              {!editingObjective && (
                <div className="grid grid-cols-3 gap-4">
                  <div className="col-span-2">
                    <Label htmlFor="profileSelect">SLA Profile *</Label>
                    <Select value={selectedProfileId} onValueChange={setSelectedProfileId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select SLA profile" />
                      </SelectTrigger>
                      <SelectContent>
                        {profiles.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-gray-500 mt-1">Objectives must belong to a profile.</p>
                  </div>
                  <div className="flex items-end">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => navigate('/profiles?create=1')}
                      className="w-full"
                    >
                      + Create Profile
                    </Button>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="metricName">Metric Name *</Label>
                  <Input
                    id="metricName"
                    value={formData.metricName}
                    onChange={(e) => setFormData({ ...formData, metricName: e.target.value })}
                    placeholder="e.g., Response Time SLA"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="metricType">Metric Type *</Label>
                  <Select
                    value={formData.metricType}
                    onValueChange={(value) => setFormData({ ...formData, metricType: value, unit: "" })}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select metric type" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.values(MetricType).map((type) => (
                        <SelectItem key={type} value={type}>
                          {formatMetricType(type)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="targetValue">Target Value *</Label>
                  <Input
                    id="targetValue"
                    type="number"
                    step="0.001"
                    value={formData.targetValue}
                    onChange={(e) => setFormData({ ...formData, targetValue: e.target.value })}
                    placeholder="1.0"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="unit">Unit *</Label>
                  <Select
                    value={formData.unit}
                    onValueChange={(value) => setFormData({ ...formData, unit: value })}
                    disabled={getUnitOptions(formData.metricType).length === 0}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select unit" />
                    </SelectTrigger>
                    <SelectContent>
                      {getUnitOptions(formData.metricType).map((unit) => (
                        <SelectItem key={unit} value={unit}>
                          {unit}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="status">Status</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) => setFormData({ ...formData, status: value as ObjectiveStatus })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ObjectiveStatus.ACTIVE}>Active</SelectItem>
                      <SelectItem value={ObjectiveStatus.INACTIVE}>Inactive</SelectItem>
                      <SelectItem value={ObjectiveStatus.DEPRECATED}>Deprecated</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    resetForm()
                    setIsCreateDialogOpen(false)
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? "Saving..." : editingObjective ? "Update Objective" : "Create Objective"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search objectives by name or metric type..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Select value={filterMetric} onValueChange={setFilterMetric}>
                <SelectTrigger className="w-40">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Metrics</SelectItem>
                  {Object.values(MetricType).map((type) => (
                    <SelectItem key={type} value={type}>
                      {formatMetricType(type)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Objectives Table */}
      <Card>
        <CardHeader>
          <CardTitle>SLA Objectives ({filteredObjectives.length})</CardTitle>
          <CardDescription>Monitor and manage performance objectives from database</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Objective Details</TableHead>
                  <TableHead>Metric Type</TableHead>
                  <TableHead>Target Value</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredObjectives.map((objective) => (
                  <TableRow key={objective.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{objective.metricName}</div>
                        <div className="text-sm text-gray-500">
                          Created: {new Date(objective.createdAt).toLocaleDateString()}
                        </div>
                        <div className="text-xs text-gray-400 mt-1">
                          Interval: {formatInterval(objective.measurementInterval)}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        {getMetricIcon(objective.metricType)}
                        <span className="text-sm">{formatMetricType(objective.metricType)}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <span className="font-medium text-blue-600">
                          {objective.targetValue} {objective.unit}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={`${getStatusColor(objective.status)} text-sm px-3 py-1`}>
                        {formatStatus(objective.status)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(objective)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openDeleteDialog(objective.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {!isLoading && filteredObjectives.length === 0 && (
            <div className="text-center py-8">
              <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No objectives found</h3>
              <p className="text-gray-500">
                {searchTerm || filterMetric !== "all"
                  ? "Try adjusting your search or filter criteria"
                  : "Create your first SLA objective to get started"}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete SLA Objective</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this SLA objective? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setIsDeleteDialogOpen(false)}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700 text-white">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
