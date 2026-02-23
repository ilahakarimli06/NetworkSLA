"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card"
import { Button } from "./ui/button"
import { Badge } from "./ui/badge"
import { Input } from "./ui/input"
import { Label } from "./ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select"
// Textarea not used
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table"
import { useToast } from "./ui/use-toast"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "./ui/alert-dialog"
import { Plus, Edit, Trash2, Target, Clock, TrendingUp, Wifi, AlertTriangle, BarChart3, Copy, Crosshair, Shield, Star, Video, Link } from "lucide-react"
import { useLanguage } from "@/contexts/LanguageContext"
import { slaObjectivesApi, slaProfilesApi } from "../api/slaProfiles"
import { SlaObjectiveDto, MetricType, ObjectiveStatus, SlaProfileDto } from "../types/api"
import { useNavigate } from "react-router-dom"
import { getUnitOptions } from "../lib/metricUtils"

export default function SLAObjectivesTab() {
  const { t } = useLanguage()
  const [objectives, setObjectives] = useState<SlaObjectiveDto[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingObjective, setEditingObjective] = useState<SlaObjectiveDto | null>(null)
  const { toast } = useToast()
  const navigate = useNavigate()

  const [formData, setFormData] = useState({
    metricName: "",
    metricType: "",
    targetValue: "",
    unit: "",
    measurementInterval: "PT1M",
  })

  const [profiles, setProfiles] = useState<SlaProfileDto[]>([])
  const [selectedProfileId, setSelectedProfileId] = useState<string>("")
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [objectiveToDeleteId, setObjectiveToDeleteId] = useState<string | null>(null)

  useEffect(() => {
    loadObjectives()
  }, [])

  useEffect(() => {
    slaProfilesApi.getAll().then(setProfiles).catch(() => setProfiles([]))
  }, [])

  const loadObjectives = async () => {
    try {
      setIsLoading(true)
      const data = await slaObjectivesApi.getAll()
      setObjectives(data || [])
    } catch (error) {
      console.error("Failed to load objectives:", error)
      toast({
        title: t('toast.error'),
        description: t('errors.loadObjectives'),
        variant: "destructive",
      })
      setObjectives([])
    } finally {
      setIsLoading(false)
    }
  }

  const getMetricIcon = (metricType: MetricType) => {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validation
    if (!editingObjective && !selectedProfileId) {
      toast({
        title: t('toast.error'),
        description: 'Lütfen bu hedef için bir SLA profili seçin.',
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
        measurementInterval: formData.measurementInterval,
        metricType: formData.metricType as MetricType,
        status: ObjectiveStatus.ACTIVE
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
      metricType: "",
      targetValue: "",
      unit: "",
      measurementInterval: "PT1M",
    })
    setEditingObjective(null)
    setSelectedProfileId("")
  }

  const handleEdit = (objective: SlaObjectiveDto) => {
    setEditingObjective(objective)
    setFormData({
      metricName: objective.metricName,
      metricType: objective.metricType,
      targetValue: objective.targetValue.toString(),
      unit: objective.unit,
      measurementInterval: objective.measurementInterval,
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
      console.error("Failed to delete SLA objective:", error)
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

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-[#23408d]">{t('objectives.title')}</h2>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#23408d] hover:bg-[#1a3270] text-white">
              <Plus className="h-4 w-4 mr-2" />
              {t('objectives.createNew')}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingObjective ? t('objectives.edit') : t('objectives.create')}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              {!editingObjective && (
                <div className="grid grid-cols-3 gap-4">
                  <div className="col-span-2">
                    <Label htmlFor="profileSelect">{t('slaProfiles.selectProfile') || 'SLA Profile'} *</Label>
                    <Select value={selectedProfileId} onValueChange={setSelectedProfileId}>
                      <SelectTrigger>
                        <SelectValue placeholder={t('slaProfiles.selectProfile') || 'Select SLA profile'} />
                      </SelectTrigger>
                      <SelectContent>
                        {profiles.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => navigate('/profiles?create=1')}
                      className="w-full"
                    >
                      + {t('slaProfiles.create') || 'Create Profile'}
                    </Button>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="metricName">{t('objectives.name')}</Label>
                  <Input
                    id="metricName"
                    value={formData.metricName}
                    onChange={(e) => setFormData({ ...formData, metricName: e.target.value })}
                    placeholder="Enter objective name"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="metricType">{t('objectives.metricType')} *</Label>
                  <Select
                    value={formData.metricType}
                    onValueChange={(value) => setFormData({ ...formData, metricType: value, unit: "" })}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t('objectives.metricType')} />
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

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="targetValue">{t('objectives.targetValue')}</Label>
                  <Input
                    id="targetValue"
                    type="number"
                    step="0.01"
                    value={formData.targetValue}
                    onChange={(e) => setFormData({ ...formData, targetValue: e.target.value })}
                    placeholder="Enter target value"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="unit">{t('objectives.unit')} *</Label>
                  <Select
                    value={formData.unit}
                    onValueChange={(value) => setFormData({ ...formData, unit: value })}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t('objectives.unit')} />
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
              </div>

              <div>
                <Label htmlFor="measurementInterval">{t('objectives.measurementInterval')}</Label>
                <Input
                  id="measurementInterval"
                  value={formData.measurementInterval}
                  onChange={(e) => setFormData({ ...formData, measurementInterval: e.target.value })}
                  placeholder="e.g., PT1M for 1 minute"
                />
              </div>

              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  {t('common.cancel')}
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Saving...' : editingObjective ? t('common.update') : t('common.create')}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
          <CardHeader>
          <CardTitle>{t('objectives.listTitle')}</CardTitle>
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
                  <TableHead>{t('objectives.table.metricName')}</TableHead>
                  <TableHead>{t('objectives.table.metricType')}</TableHead>
                  <TableHead>{t('objectives.table.targetValue')}</TableHead>
                  <TableHead>{t('objectives.table.status')}</TableHead>
                  <TableHead>{t('objectives.table.creationDate')}</TableHead>
                  <TableHead>AI/LLM Fields</TableHead>
                  <TableHead>{t('objectives.table.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {objectives.length > 0 ? (
                  objectives.map((objective) => (
                    <TableRow key={objective.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{objective.metricName}</div>
                          <div className="text-sm text-gray-500">
                             {t('objectives.intervalLabel')}: {formatInterval(objective.measurementInterval)}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          {getMetricIcon(objective.metricType)}
                          <span>{formatMetricType(objective.metricType)}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="font-medium text-[#23408d]">
                          {objective.targetValue} {objective.unit}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge 
                          className={`${
                            objective.status === ObjectiveStatus.ACTIVE 
                              ? "text-green-600 bg-green-100" 
                              : objective.status === ObjectiveStatus.INACTIVE
                              ? "text-orange-600 bg-orange-100"
                              : "text-red-600 bg-red-100"
                          } text-sm px-3 py-1`}
                        >
                          {formatStatus(objective.status)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {new Date(objective.createdAt).toLocaleDateString('tr-TR')}
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          {objective.direction && (
                            <div className="text-xs text-blue-600">Direction: {objective.direction}</div>
                          )}
                          {objective.sourceHint && (
                            <div className="text-xs text-green-600">Source: {objective.sourceHint}</div>
                          )}
                          {objective.justification && (
                            <div className="text-xs text-purple-600">Justification: {objective.justification}</div>
                          )}
                          {objective.confidence && (
                            <div className="text-xs text-orange-600">Confidence: {objective.confidence}</div>
                          )}
                          {!objective.direction && !objective.sourceHint && !objective.justification && !objective.confidence && (
                            <div className="text-xs text-gray-400">No AI/LLM data</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => handleEdit(objective)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => openDeleteDialog(objective.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                      {t('objectives.noData')}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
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
            <AlertDialogCancel onClick={() => setIsDeleteDialogOpen(false)}>
              {t('common.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700 text-white">
              {t('common.delete') || 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
