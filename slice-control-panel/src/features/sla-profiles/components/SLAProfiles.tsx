"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useLocation } from "react-router-dom"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { NumberInput } from "@/components/ui/number-input"
import { Label } from "@/components/ui/label"
// Textarea not used
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useToast } from "@/components/ui/use-toast"
import { SlaProfileStatus, SLAProfileCategory, MetricType } from "../../../types/api"
import type { SlaProfileDto, CreateSlaProfileDto, UpdateSlaProfileDto, SlaObjectiveDto, CreateSlaObjectiveDto, NetworkSliceDto } from "../../../types/api"
import { slaProfilesApi, slaObjectivesApi } from "../../../api/slaProfiles"
import { getUnitOptions } from "../../../lib/metricUtils"
import { Plus, Edit, Trash2, Shield, Zap, Activity, Smartphone, Search, Copy, Eye, X, Tag, CheckCircle, Lock, Car, Radio, Leaf, AlertTriangle } from "lucide-react"
import { ProfileSelector } from "../../../components/ProfileSelector"
import { useLanguage } from "@/contexts/LanguageContext"

// Helper interface for usage count (from slices endpoint)
interface ProfileUsage {
  [profileId: string]: number
}

export function SLAProfiles() {
  const { t } = useLanguage()
  const [profiles, setProfiles] = useState<SlaProfileDto[]>([])
  const [profileUsage, setProfileUsage] = useState<ProfileUsage>({})
  const [profileObjectivesCount, setProfileObjectivesCount] = useState<{[profileId: string]: number}>({})
  const [objectives, setObjectives] = useState<SlaObjectiveDto[]>([])
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingProfile, setEditingProfile] = useState<SlaProfileDto | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterCategory, setFilterCategory] = useState<string>("all")
  const [filterStatus, setFilterStatus] = useState<string>("all")
  const [isLoading, setIsLoading] = useState(false)
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null)
  const [isObjectivesDialogOpen, setIsObjectivesDialogOpen] = useState(false)
  const [isAddObjectiveDialogOpen, setIsAddObjectiveDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [profileToDelete, setProfileToDelete] = useState<SlaProfileDto | null>(null)
  const [nameError, setNameError] = useState<string>("")
  const [objectiveErrors, setObjectiveErrors] = useState<{[index: number]: {[field: string]: string}}>({})
  const [newObjective, setNewObjective] = useState<{
    metricName: string;
    targetValue: number;
    unit: string;
    measurementInterval: string;
    intervalValue: number;
    intervalUnit: string;
    metricType: MetricType | undefined;
  }>({
    metricName: "",
    targetValue: 0,
    unit: "",
    measurementInterval: "PT1M",
    intervalValue: 1,
    intervalUnit: "minutes",
    metricType: undefined
  })
  const [editingObjectiveId, setEditingObjectiveId] = useState<string | null>(null)
  const [editingObjectiveData, setEditingObjectiveData] = useState<{[id: string]: any}>({})
  const [confirmDeleteObjectiveId, setConfirmDeleteObjectiveId] = useState<string | null>(null)
  const [isDeleteObjectiveDialogOpen, setIsDeleteObjectiveDialogOpen] = useState(false)
  const [isDeactivationDialogOpen, setIsDeactivationDialogOpen] = useState(false)
  const [profileToDeactivate, setProfileToDeactivate] = useState<SlaProfileDto | null>(null)
  const [affectedSlices, setAffectedSlices] = useState<NetworkSliceDto[]>([])
  const [isProfileSelectorOpen, setIsProfileSelectorOpen] = useState(false)
  const [availableProfiles, setAvailableProfiles] = useState<SlaProfileDto[]>([])
  const [validationErrors, setValidationErrors] = useState<string[]>([])
  const [isValidationDialogOpen, setIsValidationDialogOpen] = useState(false)
  const { toast } = useToast()

  const [formData, setFormData] = useState<CreateSlaProfileDto>({
    name: "",
    category: SLAProfileCategory.Standard,
    adjustmentFrequency: "PT5M",
    status: SlaProfileStatus.ACTIVE,
  })
  
  const [formObjectives, setFormObjectives] = useState<Array<{
    metricName: string;
    targetValue: number;
    unit: string;
    measurementInterval: string;
    intervalValue: number;
    intervalUnit: string;
    metricType: MetricType | undefined;
  }>>([])
  // Bridge metric type -> unit options in the same render within Create Profile dialog
  const [formUnitOptionsMap, setFormUnitOptionsMap] = useState<{[index: number]: string[]}>({})
  const [formUnitOpenMap, setFormUnitOpenMap] = useState<{[index: number]: boolean}>({})

  const handleFormMetricTypeChange = (index: number, value: MetricType) => {
    // Update the objective's metric type and clear unit
    const updated = formObjectives.map((obj, i) => i === index ? ({ ...obj, metricType: value as MetricType, unit: '' }) : obj)
    setFormObjectives(updated)
    // Compute unit options immediately and open the unit select
    const options = getUnitOptions(value as unknown as string)
    setFormUnitOptionsMap(prev => ({ ...prev, [index]: options }))
    setFormUnitOpenMap(prev => ({ ...prev, [index]: true }))
  }
  
  const addFormObjective = () => {
    const newIndex = formObjectives.length
    setFormObjectives([...formObjectives, {
      metricName: "",
      targetValue: 0,
      unit: "",
      measurementInterval: "PT1M",
      intervalValue: 1,
      intervalUnit: "minutes",
      metricType: undefined // No default metric type
    }])
    
    // Clear any existing errors for the new objective
    const newErrors = { ...objectiveErrors }
    delete newErrors[newIndex]
    setObjectiveErrors(newErrors)
  }

  // Initialize interval values from ISO format
  const initializeObjectiveIntervals = (objectives: any[]) => {
    return objectives.map(obj => {
      if (!obj.intervalValue || !obj.intervalUnit) {
        const parsed = parseIso8601ToInterval(obj.measurementInterval || "PT1M")
        return {
          ...obj,
          intervalValue: parsed.value,
          intervalUnit: parsed.unit
        }
      }
      return obj
    })
  }

  const removeFormObjective = (index: number) => {
    setFormObjectives(formObjectives.filter((_, i) => i !== index))
    
    // Remove errors for the deleted objective and reindex remaining ones
    const newErrors: {[index: number]: {[field: string]: string}} = {}
    Object.keys(objectiveErrors).forEach(key => {
      const oldIndex = parseInt(key)
      if (oldIndex < index) {
        newErrors[oldIndex] = objectiveErrors[oldIndex]
      } else if (oldIndex > index) {
        newErrors[oldIndex - 1] = objectiveErrors[oldIndex]
      }
    })
    setObjectiveErrors(newErrors)
  }

  const updateFormObjective = (index: number, field: string, value: any) => {
    const updated = formObjectives.map((obj, i) => {
      if (i === index) {
        const updatedObj = { ...obj, [field]: value }
        
        // Update measurementInterval when intervalValue or intervalUnit changes
        if (field === 'intervalValue' || field === 'intervalUnit') {
          const intervalValue = field === 'intervalValue' ? value : obj.intervalValue
          const intervalUnit = field === 'intervalUnit' ? value : obj.intervalUnit
          updatedObj.measurementInterval = intervalToIso8601(intervalValue, intervalUnit)
        }
        
        return updatedObj
      }
      return obj
    })
    setFormObjectives(updated)
    
    // Validate the updated field
    validateObjective(index, field, value)
  }

  const checkNameAvailability = async (name: string) => {
    if (!name.trim()) {
      setNameError("")
      return
    }

    const duplicateName = profiles.find(p => 
      p.name.toLowerCase() === name.toLowerCase() && 
      (!editingProfile || p.id !== editingProfile.id)
    )
    
    if (duplicateName) {
      setNameError("A profile with this name already exists")
    } else {
      setNameError("")
    }
  }

  const validateObjective = (index: number, field: string, value: any) => {
    const errors = { ...objectiveErrors }
    
    if (!errors[index]) {
      errors[index] = {}
    }

    switch (field) {
      case 'metricName':
        if (!value || !value.trim()) {
          errors[index][field] = t('validation.objectiveMetricNameRequired').replace('{index}', String(index + 1))
        } else {
          delete errors[index][field]
        }
        break
      case 'targetValue':
        if (!value || value <= 0) {
          errors[index][field] = t('validation.objectiveTargetValueRequired').replace('{index}', String(index + 1))
        } else {
          delete errors[index][field]
        }
        break
      case 'unit':
        if (!value || !value.trim()) {
          errors[index][field] = t('validation.objectiveUnitRequired').replace('{index}', String(index + 1))
        } else {
          delete errors[index][field]
        }
        break
      case 'intervalValue':
        if (!value || value <= 0) {
          errors[index][field] = t('validation.objectiveIntervalValueRequired').replace('{index}', String(index + 1))
        } else {
          delete errors[index][field]
        }
        break
      case 'intervalUnit':
        if (!value || !value.trim()) {
          errors[index][field] = t('validation.objectiveIntervalUnitRequired').replace('{index}', String(index + 1))
        } else {
          delete errors[index][field]
        }
        break
      case 'metricType':
        if (!value) {
          errors[index][field] = t('validation.objectiveMetricTypeRequired').replace('{index}', String(index + 1))
        } else {
          delete errors[index][field]
        }
        break
    }

    // Remove empty error objects
    if (Object.keys(errors[index]).length === 0) {
      delete errors[index]
    }

    setObjectiveErrors(errors)
  }

  // Load profiles on component mount
  useEffect(() => {
    loadProfiles()
  }, [])

  // Open create dialog if navigated with ?create=1
  const location = useLocation()
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    if (params.get('create') === '1') {
      setIsCreateDialogOpen(true)
    }
  }, [location.search])

  const loadProfiles = async () => {
    try {
      setIsLoading(true)
      const profilesData = await slaProfilesApi.getAll()
      setProfiles(profilesData)
      
      // Load usage count and objectives count for each profile
      const usageData: ProfileUsage = {}
      const objectivesCountData: {[profileId: string]: number} = {}
      
      await Promise.all(
        profilesData.map(async (profile) => {
          try {
            // Load usage count
            const slices = await slaProfilesApi.getSlicesByProfileId(profile.id)
            usageData[profile.id] = slices.length
            
            // Load objectives count
            const objectives = await slaObjectivesApi.getByProfileId(profile.id)
            objectivesCountData[profile.id] = objectives.length
          } catch {
            usageData[profile.id] = 0
            objectivesCountData[profile.id] = 0
          }
        })
      )
      
      setProfileUsage(usageData)
      setProfileObjectivesCount(objectivesCountData)
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load SLA profiles. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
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

  const getCategoryDisplayName = (category: SLAProfileCategory) => {
    switch (category) {
      case SLAProfileCategory.HighPerformance:
        return t('category.HighPerformance')
      case SLAProfileCategory.Standard:
        return t('category.Standard')
      case SLAProfileCategory.IoTOptimized:
        return t('category.IoTOptimized')
      case SLAProfileCategory.MissionCritical:
        return t('category.MissionCritical')
      case SLAProfileCategory.MassiveConnectivity:
        return t('category.MassiveConnectivity')
      case SLAProfileCategory.LatencySensitive:
        return t('category.LatencySensitive')
      case SLAProfileCategory.BandwidthIntensive:
        return t('category.BandwidthIntensive')
      case SLAProfileCategory.SecureComm:
        return t('category.SecureComm')
      case SLAProfileCategory.Vehicular:
        return t('category.Vehicular')
      case SLAProfileCategory.RemoteControl:
        return t('category.RemoteControl')
      case SLAProfileCategory.EnergyEfficient:
        return t('category.EnergyEfficient')
      default:
        return String(category)
    }
  }

  const formatAdjustmentFrequency = (duration: string) => {
    // Parse ISO 8601 duration (e.g., "PT5M" = 5 minutes, "PT1H" = 1 hour)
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
    // Return "Never" for PT0M (zero duration) instead of showing the raw ISO format
    return "Never"
  }

  const iso8601ToTimeSpan = (iso8601: string): string => {
    // Convert ISO 8601 to .NET TimeSpan format
    const match = iso8601.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/)
    if (!match) return "00:00:00"
    
    const hours = parseInt(match[1] || '0')
    const minutes = parseInt(match[2] || '0')
    const seconds = parseInt(match[3] || '0')
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
  }

  const timeSpanToIso8601 = (timeSpan: string): string => {
    // Convert .NET TimeSpan to ISO 8601 format
    const parts = timeSpan.split(':')
    if (parts.length !== 3) return "PT0M"
    
    const hours = parseInt(parts[0])
    const minutes = parseInt(parts[1])
    const seconds = parseInt(parts[2])
    
    if (hours > 0) {
      return `PT${hours}H${minutes > 0 ? minutes + 'M' : ''}`
    } else if (minutes > 0) {
      return `PT${minutes}M`
    } else if (seconds > 0) {
      return `PT${seconds}S`
    }
    return "PT0M"
  }

  const intervalToIso8601 = (value: number, unit: string): string => {
    if (value <= 0) return "PT1M"
    
    switch (unit) {
      case "seconds":
        return `PT${value}S`
      case "minutes":
        return `PT${value}M`
      case "hours":
        return `PT${value}H`
      default:
        return "PT1M"
    }
  }

  const parseIso8601ToInterval = (iso8601: string): { value: number, unit: string } => {
    const match = iso8601.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/)
    if (!match) return { value: 1, unit: "minutes" }
    
    const hours = parseInt(match[1] || '0')
    const minutes = parseInt(match[2] || '0')
    const seconds = parseInt(match[3] || '0')
    
    if (hours > 0) {
      return { value: hours, unit: "hours" }
    } else if (minutes > 0) {
      return { value: minutes, unit: "minutes" }
    } else if (seconds > 0) {
      return { value: seconds, unit: "seconds" }
    }
    return { value: 1, unit: "minutes" }
  }

  const handleViewObjectives = async (profileId: string) => {
    try {
      setSelectedProfileId(profileId)
      const objectivesData = await slaObjectivesApi.getByProfileId(profileId)
      setObjectives(objectivesData)
      setIsObjectivesDialogOpen(true)
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load objectives. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleAddObjectiveToProfile = (profileId: string) => {
    setSelectedProfileId(profileId)
    setNewObjective({
      metricName: "",
      targetValue: 0,
      unit: "",
      measurementInterval: "PT1M",
      intervalValue: 1,
      intervalUnit: "minutes",
      metricType: undefined
    })
    setIsAddObjectiveDialogOpen(true)
  }

  const handleSaveNewObjective = async () => {
    // Comprehensive validation
    const errors: string[] = []
    
    if (!newObjective.metricName || !newObjective.metricName.trim()) {
      errors.push("Metric name is required and cannot be empty")
    }
    
    if (!newObjective.unit || !newObjective.unit.trim()) {
      errors.push("Unit is required and cannot be empty")
    }
    
    if (!newObjective.targetValue || newObjective.targetValue <= 0) {
      errors.push("Target value is required and must be greater than 0")
    }
    
    if (!newObjective.intervalValue || newObjective.intervalValue <= 0) {
      errors.push("Interval value is required and must be greater than 0")
    }
    
    if (!newObjective.intervalUnit || !newObjective.intervalUnit.trim()) {
      errors.push("Interval unit is required")
    }
    
    if (!newObjective.metricType) {
      errors.push("Metric type is required")
    }
    
    if (!selectedProfileId) {
      errors.push("Profile ID is missing")
    }

    if (errors.length > 0) {
      toast({
        title: "Validation Error",
        description: errors.join(". "),
        variant: "destructive",
      })
      return
    }

    try {
      const measurementInterval = intervalToIso8601(newObjective.intervalValue, newObjective.intervalUnit)
      
      await slaObjectivesApi.create(selectedProfileId!, {
        metricName: newObjective.metricName,
        targetValue: newObjective.targetValue,
        unit: newObjective.unit,
        measurementInterval: measurementInterval,
        metricType: newObjective.metricType!
      })

      toast({
        title: "Success",
        description: "Objective added successfully.",
      })

      // Reset form
      setNewObjective({
        metricName: "",
        targetValue: 0,
        unit: "",
        measurementInterval: "PT1M",
        intervalValue: 1,
        intervalUnit: "minutes",
        metricType: undefined
      })
      
      setIsAddObjectiveDialogOpen(false)
      
      // Refresh objectives list if dialog is open
      if (isObjectivesDialogOpen && selectedProfileId) {
        const objectivesData = await slaObjectivesApi.getByProfileId(selectedProfileId)
        setObjectives(objectivesData)
      }
      
      // Refresh objectives count
      loadProfiles()
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add objective. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleEditObjective = (objective: SlaObjectiveDto) => {
    const interval = parseIso8601ToInterval(objective.measurementInterval)
    setEditingObjectiveId(objective.id)
    setEditingObjectiveData({
      [objective.id]: {
        metricName: objective.metricName,
        targetValue: objective.targetValue,
        unit: objective.unit,
        intervalValue: interval.value,
        intervalUnit: interval.unit,
        measurementInterval: objective.measurementInterval
      }
    })
  }

  const handleSaveObjective = async (objectiveId: string) => {
    const data = editingObjectiveData[objectiveId]
    if (!data) return

    try {
      const measurementInterval = intervalToIso8601(data.intervalValue, data.intervalUnit)
      
      await slaObjectivesApi.update(objectiveId, {
        metricName: data.metricName,
        targetValue: data.targetValue,
        unit: data.unit,
        measurementInterval: measurementInterval
      })

      toast({
        title: "Success",
        description: "Objective updated successfully.",
      })

      setEditingObjectiveId(null)
      setEditingObjectiveData({})
      
      // Refresh objectives list
      if (selectedProfileId) {
        const objectivesData = await slaObjectivesApi.getByProfileId(selectedProfileId)
        setObjectives(objectivesData)
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update objective. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleCancelEdit = () => {
    setEditingObjectiveId(null)
    setEditingObjectiveData({})
  }

  const handleDeleteObjective = (objectiveId: string) => {
    setConfirmDeleteObjectiveId(objectiveId)
    setIsDeleteObjectiveDialogOpen(true)
  }

  const confirmDeleteObjective = async () => {
    if (!confirmDeleteObjectiveId) return
    
    try {
      await slaObjectivesApi.delete(confirmDeleteObjectiveId)
      
      toast({
        title: "Success",
        description: "Objective deleted successfully.",
      })
      
      // Refresh objectives list
      if (selectedProfileId) {
        const objectivesData = await slaObjectivesApi.getByProfileId(selectedProfileId)
        setObjectives(objectivesData)
      }
      
      // Refresh objectives count
      loadProfiles()
      
      // Close dialog and reset state
      setIsDeleteObjectiveDialogOpen(false)
      setConfirmDeleteObjectiveId(null)
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete objective. Please try again.",
        variant: "destructive",
      })
    }
  }

  const updateEditingObjective = (objectiveId: string, field: string, value: any) => {
    setEditingObjectiveData(prev => ({
      ...prev,
      [objectiveId]: {
        ...prev[objectiveId],
        [field]: value,
        measurementInterval: (field === 'intervalValue' || field === 'intervalUnit') 
          ? intervalToIso8601(
              field === 'intervalValue' ? value : prev[objectiveId].intervalValue,
              field === 'intervalUnit' ? value : prev[objectiveId].intervalUnit
            )
          : prev[objectiveId].measurementInterval
      }
    }))
  }

  const getObjectivesByProfileId = (profileId: string) => {
    return objectives.filter(obj => obj.slaProfileId === profileId)
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "High":
        return "bg-red-100 text-red-800 border-red-200"
      case "Medium":
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
      case "Low":
        return "bg-green-100 text-green-800 border-green-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    
    try {
      setIsLoading(true)
      
      // Check for name errors (including real-time validation)
      if (nameError) {
        toast({
          title: "Validation Error",
          description: nameError,
          variant: "destructive",
        })
        setIsLoading(false)
        return
      }

      // Double-check for duplicate profile names
      const duplicateName = profiles.find(p => 
        p.name.toLowerCase() === formData.name.toLowerCase() && 
        (!editingProfile || p.id !== editingProfile.id)
      )
      
      if (duplicateName) {
        toast({
          title: t('validation.formTitle'),
          description: t('validation.duplicateProfileName').replace('{name}', formData.name),
          variant: "destructive",
        })
        setIsLoading(false)
        return
      }

      // Validate adjustment frequency
      if (!formData.adjustmentFrequency || !formData.adjustmentFrequency.trim()) {
        toast({
          title: t('validation.formTitle'),
          description: "Adjustment frequency is required",
          variant: "destructive",
        })
        setIsLoading(false)
        return
      }

      // Validate objectives when creating new profile
      if (!editingProfile) {
        if (formObjectives.length === 0) {
          toast({
            title: t('validation.formTitle'),
            description: t('validation.atLeastOneObjective'),
            variant: "destructive",
          })
          setIsLoading(false)
          return
        }

                 // Check each objective for required fields
         const objectiveErrors: string[] = []
         formObjectives.forEach((objective, index) => {
           if (!objective.metricName || !objective.metricName.trim()) {
             objectiveErrors.push(t('validation.objectiveMetricNameRequired').replace('{index}', String(index + 1)))
           }
           if (!objective.targetValue || objective.targetValue <= 0) {
             objectiveErrors.push(t('validation.objectiveTargetValueRequired').replace('{index}', String(index + 1)))
           }
           if (!objective.unit || !objective.unit.trim()) {
             objectiveErrors.push(t('validation.objectiveUnitRequired').replace('{index}', String(index + 1)))
           }
           if (!objective.intervalValue || objective.intervalValue <= 0) {
             objectiveErrors.push(t('validation.objectiveIntervalValueRequired').replace('{index}', String(index + 1)))
           }
           if (!objective.intervalUnit || !objective.intervalUnit.trim()) {
             objectiveErrors.push(t('validation.objectiveIntervalUnitRequired').replace('{index}', String(index + 1)))
           }
           if (!objective.metricType) {
             objectiveErrors.push(t('validation.objectiveMetricTypeRequired').replace('{index}', String(index + 1)))
           }
         })

        if (objectiveErrors.length > 0) {
          setValidationErrors(objectiveErrors)
          setIsValidationDialogOpen(true)
          setIsLoading(false)
          return
        }
      }
      
      if (editingProfile) {
        // Check if trying to change deprecated profile to active/inactive
        if (editingProfile.status === SlaProfileStatus.DEPRECATED && 
            (formData.status === SlaProfileStatus.ACTIVE || formData.status === SlaProfileStatus.INACTIVE)) {
          toast({
            title: "Invalid Status Change",
            description: "Deprecated profiles cannot be changed to Active or Inactive status.",
            variant: "destructive",
          })
          setIsLoading(false)
          return
        }
        
        // Check if status is changing from Active to Inactive
        if (editingProfile.status === SlaProfileStatus.ACTIVE && formData.status === SlaProfileStatus.INACTIVE) {
          try {
            // Check if there are affected slices
            const slices = await slaProfilesApi.getSlicesByProfileId(editingProfile.id)
            if (slices.length > 0) {
              // There are affected slices, show deactivation dialog
              setAffectedSlices(slices)
              setProfileToDeactivate(editingProfile)
              setIsDeactivationDialogOpen(true)
              setIsCreateDialogOpen(false)
              setIsLoading(false)
              return
            }
          } catch (error) {
            console.error("Error checking affected slices:", error)
          }
        }
        
        // Update existing profile
        const updateData: UpdateSlaProfileDto = {
          name: formData.name,
          category: formData.category,
          adjustmentFrequency: formData.adjustmentFrequency,
          status: formData.status,
        }
        
        await slaProfilesApi.update(editingProfile.id, updateData)
        
        // Show appropriate toast message based on status change
        if (editingProfile.status === SlaProfileStatus.ACTIVE && formData.status === SlaProfileStatus.INACTIVE) {
          toast({
            title: "Profile Deactivated",
            description: "SLA profile has been successfully deactivated.",
          })
        } else {
          toast({
            title: "Success",
            description: "SLA profile updated successfully.",
          })
        }
      } else {
        // Create new profile with objectives
        const createData: CreateSlaProfileDto = {
          name: formData.name,
          category: formData.category,
          adjustmentFrequency: formData.adjustmentFrequency,
          status: formData.status,
                                           objectives: formObjectives.filter(obj => 
              obj.metricName && obj.targetValue > 0 && obj.unit && obj.metricType
            ).map(obj => ({
              metricName: obj.metricName,
              targetValue: obj.targetValue,
              unit: obj.unit,
              measurementInterval: obj.measurementInterval,
              metricType: obj.metricType!
            }))
        }
        
        await slaProfilesApi.create(createData)
        toast({
          title: "Success",
          description: "SLA profile created successfully.",
        })
      }
      
      setIsCreateDialogOpen(false)
      resetForm()
      loadProfiles()
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save profile. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const resetForm = () => {
    setFormData({
      name: "",
      category: SLAProfileCategory.Standard,
      adjustmentFrequency: "PT5M",
      status: SlaProfileStatus.ACTIVE,
    })
    setFormObjectives([])
    setEditingProfile(null)
    setNameError("")
    setObjectiveErrors({})
    setValidationErrors([])
    setIsValidationDialogOpen(false)
  }

  const handleEdit = (profile: SlaProfileDto) => {
    setEditingProfile(profile)
    setFormData({
      name: profile.name,
      category: profile.category,
      adjustmentFrequency: profile.adjustmentFrequency,
      status: profile.status,
    })
    setFormObjectives([]) // Clear objectives when editing
    setNameError("") // Clear any existing name error
    setIsCreateDialogOpen(true)
  }

  const handleDeleteClick = (profile: SlaProfileDto) => {
    setProfileToDelete(profile)
    setIsDeleteDialogOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!profileToDelete) return
    
    try {
      await slaProfilesApi.delete(profileToDelete.id)
      toast({
        title: "Success",
        description: "SLA profile deleted successfully.",
      })
      loadProfiles()
      setIsDeleteDialogOpen(false)
      setProfileToDelete(null)
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete profile. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleDuplicate = async (profile: SlaProfileDto) => {
    try {
      const duplicateData: CreateSlaProfileDto = {
        name: `${profile.name} (Copy)`,
        category: profile.category,
        adjustmentFrequency: profile.adjustmentFrequency,
        status: SlaProfileStatus.ACTIVE,
      }
      
      await slaProfilesApi.create(duplicateData)
      toast({
        title: "Success",
        description: "SLA profile duplicated successfully.",
      })
      loadProfiles()
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to duplicate profile. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleDeactivateProfile = async (profile: SlaProfileDto) => {
    try {
      // Get affected slices
      const slices = await slaProfilesApi.getSlicesByProfileId(profile.id)
      setAffectedSlices(slices)
      setProfileToDeactivate(profile)
      
      if (slices.length > 0) {
        // Show deactivation dialog with options
        setIsDeactivationDialogOpen(true)
      } else {
        // No affected slices, deactivate directly
        await slaProfilesApi.update(profile.id, { status: SlaProfileStatus.INACTIVE })
        toast({
          title: "Profile Deactivated",
          description: "SLA profile has been successfully deactivated.",
        })
        loadProfiles()
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to check affected slices. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleDeactivationChoice = async (choice: string) => {
    if (!profileToDeactivate) return

    try {
      switch (choice) {
        case "manual":
          // Get available active profiles (excluding current one)
          const allProfiles = await slaProfilesApi.getAll()
          const activeProfiles = allProfiles.filter(p => 
            p.status === SlaProfileStatus.ACTIVE && p.id !== profileToDeactivate.id
          )
          setAvailableProfiles(activeProfiles)
          setIsProfileSelectorOpen(true)
          setIsDeactivationDialogOpen(false)
          break
          
        case "force":
          // Deactivate without changes
          await slaProfilesApi.update(profileToDeactivate.id, { status: SlaProfileStatus.INACTIVE })
          toast({
            title: "Profile Deactivated",
            description: "SLA profile has been deactivated. Affected slices may experience service disruptions.",
            variant: "destructive",
          })
          loadProfiles()
          setIsDeactivationDialogOpen(false)
          break
          
        case "cancel":
          setIsDeactivationDialogOpen(false)
          break
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to process deactivation. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleProfileSelection = async (selectedProfile: SlaProfileDto) => {
    if (!profileToDeactivate) return

    try {
      // Reassign slices to selected profile
      await slaProfilesApi.reassignSlices(
        profileToDeactivate.id,
        selectedProfile.id,
        affectedSlices.map(s => s.id)
      )

      // Deactivate the original profile
      await slaProfilesApi.update(profileToDeactivate.id, { status: SlaProfileStatus.INACTIVE })

      toast({
        title: "Profile Deactivated",
        description: `${affectedSlices.length} slice(s) have been reassigned to "${selectedProfile.name}" and the profile has been deactivated.`,
      })

      loadProfiles()
      setIsProfileSelectorOpen(false)
      setProfileToDeactivate(null)
      setAffectedSlices([])
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to reassign slices. Please try again.",
        variant: "destructive",
      })
    }
  }

  const toggleProfileStatus = async (id: string) => {
    try {
      const profile = profiles.find(p => p.id === id)
      if (!profile) return
      
      const newStatus = profile.status === SlaProfileStatus.ACTIVE 
        ? SlaProfileStatus.INACTIVE 
        : SlaProfileStatus.ACTIVE
      
      await slaProfilesApi.update(id, { status: newStatus })
      loadProfiles()
      
      toast({
        title: "Status Updated", 
        description: "SLA profile status has been updated.",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update profile status. Please try again.",
        variant: "destructive",
      })
    }
  }

  const filteredProfiles = profiles.filter((profile) => {
    const matchesSearch = profile.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = filterCategory === "all" || profile.category === filterCategory
    const matchesStatus = filterStatus === "all" || profile.status === filterStatus
    return matchesSearch && matchesCategory && matchesStatus
  })

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Profiles</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{profiles.length}</div>
            <p className="text-xs text-muted-foreground">{profiles.filter((p) => p.status === SlaProfileStatus.ACTIVE).length} active</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Usage</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Object.values(profileUsage).reduce((sum, count) => sum + count, 0)}</div>
            <p className="text-xs text-muted-foreground">slices using profiles</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Objectives</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Object.values(profileObjectivesCount).reduce((sum, count) => sum + count, 0)}
            </div>
            <p className="text-xs text-muted-foreground">across all profiles</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Categories</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{new Set(profiles.map(p => p.category)).size}</div>
            <p className="text-xs text-muted-foreground">unique categories</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="text-xl font-semibold">SLA Profiles</CardTitle>
              <CardDescription>
                Manage service level agreement profiles and their performance requirements
              </CardDescription>
            </div>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-blue-600 hover:bg-blue-700">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Profile
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                      <DialogTitle>{editingProfile ? t('slaProfiles.editTitle') : t('slaProfiles.createTitle')}</DialogTitle>
                  <DialogDescription>
                        {t('slaProfiles.description')}
                        {!editingProfile && (
                          <span className="block mt-2 text-sm text-amber-600">
                            {t('slaProfiles.requiredNote')}
                          </span>
                        )}
                  </DialogDescription>
                </DialogHeader>

                {/* Deprecated Profile Warning */}
                {editingProfile?.status === SlaProfileStatus.DEPRECATED && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <Lock className="h-5 w-5 text-amber-400" />
                      </div>
                      <div className="ml-3">
                        <p className="text-sm text-amber-800">
                          <strong>Deprecated Profile:</strong> This profile is deprecated and its status cannot be changed to Active or Inactive.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">{t('slaProfiles.profileName')}</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => {
                          setFormData({ ...formData, name: e.target.value })
                          checkNameAvailability(e.target.value)
                        }}
                         placeholder={t('slaProfiles.profileName')}
                        required
                      />
                      {nameError && <p className="text-sm text-red-600 mt-1">{nameError}</p>}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="category">{t('common.category')}</Label>
                      <Select
                        value={formData.category}
                        onValueChange={(value) => setFormData({ ...formData, category: value as SLAProfileCategory })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={SLAProfileCategory.HighPerformance}>High Performance</SelectItem>
                          <SelectItem value={SLAProfileCategory.Standard}>Standard</SelectItem>
                          <SelectItem value={SLAProfileCategory.IoTOptimized}>IoT Optimized</SelectItem>
                          <SelectItem value={SLAProfileCategory.MissionCritical}>Mission Critical</SelectItem>
                          <SelectItem value={SLAProfileCategory.MassiveConnectivity}>Massive Connectivity</SelectItem>
                          <SelectItem value={SLAProfileCategory.LatencySensitive}>Latency Sensitive</SelectItem>
                          <SelectItem value={SLAProfileCategory.BandwidthIntensive}>Bandwidth Intensive</SelectItem>
                          <SelectItem value={SLAProfileCategory.SecureComm}>Secure Communication</SelectItem>
                          <SelectItem value={SLAProfileCategory.Vehicular}>Vehicular</SelectItem>
                          <SelectItem value={SLAProfileCategory.RemoteControl}>Remote Control</SelectItem>
                          <SelectItem value={SLAProfileCategory.EnergyEfficient}>Energy Efficient</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="adjustmentFrequency">{t('slaProfiles.adjustmentFrequency')} *</Label>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm text-gray-600">{t('common.every')}</span>
                        <NumberInput
                          min={1}
                          value={formData.adjustmentFrequency ? parseInt(formData.adjustmentFrequency.replace(/PT(\d+)[SMH]/, '$1')) || undefined : undefined}
                          onChange={(value) => {
                            if (value !== undefined && value >= 1) {
                              setFormData({ ...formData, adjustmentFrequency: `PT${value}M` })
                            }
                          }}
                          className="w-20"
                        />
                        <Select
                          value={formData.adjustmentFrequency ? 
                            (formData.adjustmentFrequency.includes('H') ? 'hours' : 
                             formData.adjustmentFrequency.includes('S') ? 'seconds' : 'minutes') : 'minutes'}
                          onValueChange={(value) => {
                            const currentValue = formData.adjustmentFrequency ? parseInt(formData.adjustmentFrequency.replace(/PT(\d+)[SMH]/, '$1')) || 1 : 1
                            setFormData({ ...formData, adjustmentFrequency: `PT${currentValue}${value === 'hours' ? 'H' : value === 'seconds' ? 'S' : 'M'}` })
                          }}
                        >
                          <SelectTrigger className="w-24">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                          <SelectItem value="seconds">{t('common.seconds')}</SelectItem>
                          <SelectItem value="minutes">{t('common.minutes')}</SelectItem>
                          <SelectItem value="hours">{t('common.hours')}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="status">{t('common.status')}</Label>
                      <Select
                        value={formData.status}
                        onValueChange={(value) => {
                          const newStatus = value as SlaProfileStatus
                          setFormData({ ...formData, status: newStatus })
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={t('slaProfiles.selectStatus')} />
                        </SelectTrigger>
                        <SelectContent>
                          {editingProfile?.status === SlaProfileStatus.DEPRECATED ? (
                            // If editing a deprecated profile, only allow deprecated status
                            <SelectItem value={SlaProfileStatus.DEPRECATED}>{t('status.DEPRECATED')}</SelectItem>
                          ) : (
                            // For all other cases, show all status options
                            <>
                              <SelectItem value={SlaProfileStatus.ACTIVE}>{t('status.ACTIVE')}</SelectItem>
                              <SelectItem value={SlaProfileStatus.INACTIVE}>{t('status.INACTIVE')}</SelectItem>
                              <SelectItem value={SlaProfileStatus.DEPRECATED}>{t('status.DEPRECATED')}</SelectItem>
                            </>
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Objectives Section - only show when creating new profile */}
                  {!editingProfile?.id ? (
                    <Card>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg">{t('slaProfiles.objectives')}</CardTitle>
                          <Button type="button" onClick={addFormObjective} size="sm" variant="outline">
                            <Plus className="h-4 w-4 mr-2" />
                            {t('slaProfiles.addObjective')}
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {formObjectives.length === 0 ? (
                          <p className="text-sm text-gray-500 text-center py-4">
                            {t('slaProfiles.noObjectives')}
                          </p>
                        ) : (
                          formObjectives.map((objective, index) => (
                            <div key={index} className="border rounded-lg p-4 space-y-3">
                              <div className="flex items-center justify-between">
                                <h4 className="font-medium">{t('sidebar.slaObjectives')} {index + 1}</h4>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => removeFormObjective(index)}
                                  className="text-red-600 hover:text-red-700"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                              <div className="grid grid-cols-3 gap-3">
                                <div>
                                  <Label className="text-sm">{t('objective.metricName')} *</Label>
                                  <Input
                                    value={objective.metricName}
                                    onChange={(e) => updateFormObjective(index, 'metricName', e.target.value)}
                                    placeholder="e.g., Latency"
                                    className={`text-sm ${objectiveErrors[index]?.metricName ? 'border-red-500' : ''}`}
                                  />
                                  {objectiveErrors[index]?.metricName && (
                                    <p className="text-xs text-red-600 mt-1">{objectiveErrors[index].metricName}</p>
                                  )}
                                </div>
                                <div>
                                  <Label className="text-sm">Metric Type *</Label>
                                  <Select
                                    value={objective.metricType}
                                    onValueChange={(value) => handleFormMetricTypeChange(index, value as MetricType)}
                                  >
                                    <SelectTrigger className={`text-sm ${objectiveErrors[index]?.metricType ? 'border-red-500' : ''}`}>
                                      <SelectValue placeholder="Select metric type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value={MetricType.LATENCY}>Latency</SelectItem>
                                      <SelectItem value={MetricType.JITTER}>Jitter</SelectItem>
                                      <SelectItem value={MetricType.ONE_WAY_DELAY}>One Way Delay</SelectItem>
                                      <SelectItem value={MetricType.ROUND_TRIP_TIME}>Round Trip Time</SelectItem>
                                      <SelectItem value={MetricType.TRANSMISSION_DELAY}>Transmission Delay</SelectItem>
                                      <SelectItem value={MetricType.THROUGHPUT}>Throughput</SelectItem>
                                      <SelectItem value={MetricType.BANDWIDTH}>Bandwidth</SelectItem>
                                      <SelectItem value={MetricType.DATA_RATE}>Data Rate</SelectItem>
                                      <SelectItem value={MetricType.AVAILABILITY}>Availability</SelectItem>
                                      <SelectItem value={MetricType.RELIABILITY}>Reliability</SelectItem>
                                      <SelectItem value={MetricType.UPTIME}>Uptime</SelectItem>
                                      <SelectItem value={MetricType.FAILURE_RATE}>Failure Rate</SelectItem>
                                      <SelectItem value={MetricType.PACKET_LOSS_RATE}>Packet Loss Rate</SelectItem>
                                      <SelectItem value={MetricType.DUPLICATION_RATE}>Duplication Rate</SelectItem>
                                      <SelectItem value={MetricType.OUT_OF_ORDER_RATE}>Out of Order Rate</SelectItem>
                                      <SelectItem value={MetricType.BIT_ERROR_RATE}>Bit Error Rate</SelectItem>
                                      <SelectItem value={MetricType.MEASUREMENT_ACCURACY}>Measurement Accuracy</SelectItem>
                                      <SelectItem value={MetricType.TIMESTAMP_ACCURACY}>Timestamp Accuracy</SelectItem>
                                      <SelectItem value={MetricType.SERVICE_STABILITY}>Service Stability</SelectItem>
                                      <SelectItem value={MetricType.VARIANCE}>Variance</SelectItem>
                                      <SelectItem value={MetricType.MEAN_OPINION_SCORE}>Mean Opinion Score</SelectItem>
                                      <SelectItem value={MetricType.FRAME_RATE}>Frame Rate</SelectItem>
                                      <SelectItem value={MetricType.CONNECTION_SETUP_TIME}>Connection Setup Time</SelectItem>
                                      <SelectItem value={MetricType.SESSION_CONTINUITY}>Session Continuity</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  {objectiveErrors[index]?.metricType && (
                                    <p className="text-xs text-red-600 mt-1">{objectiveErrors[index].metricType}</p>
                                  )}
                                </div>
                                <div>
                                  <Label className="text-sm">{t('objective.targetValue')} *</Label>
                                  <NumberInput
                                    step={0.001}
                                    value={objective.targetValue}
                                    onChange={(value) => updateFormObjective(index, 'targetValue', value || 0)}
                                    placeholder="10"
                                    className={`text-sm ${objectiveErrors[index]?.targetValue ? 'border-red-500' : ''}`}
                                  />
                                  {objectiveErrors[index]?.targetValue && (
                                    <p className="text-xs text-red-600 mt-1">{objectiveErrors[index].targetValue}</p>
                                  )}
                                </div>
                                <div>
                                  <Label className="text-sm">{t('objective.unit')} *</Label>
                                  <Select
                                    value={objective.unit}
                                    onValueChange={(value) => {
                                      updateFormObjective(index, 'unit', value)
                                      setFormUnitOpenMap(prev => ({ ...prev, [index]: false }))
                                    }}
                                    open={!!formUnitOpenMap[index]}
                                    onOpenChange={(open) => setFormUnitOpenMap(prev => ({ ...prev, [index]: open }))}
                                    disabled={(formUnitOptionsMap[index] ?? getUnitOptions(objective.metricType || "")).length === 0}
                                  >
                                    <SelectTrigger className={`text-sm ${objectiveErrors[index]?.unit ? 'border-red-500' : ''}`}>
                                      <SelectValue placeholder="Select unit" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {(formUnitOptionsMap[index] ?? getUnitOptions(objective.metricType || "")).map((unit) => (
                                        <SelectItem key={unit} value={unit}>
                                          {unit}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                  {objectiveErrors[index]?.unit && (
                                    <p className="text-xs text-red-600 mt-1">{objectiveErrors[index].unit}</p>
                                  )}
                                </div>
                                <div>
                                  <Label className="text-sm">{t('objective.measurementInterval')} *</Label>
                                  <div className="flex items-center space-x-1">
                                    <span className="text-xs text-gray-600">{t('objective.every')}</span>
                                    <NumberInput
                                      min={1}
                                      step={1}
                                      value={objective.intervalValue}
                                      onChange={(value) => updateFormObjective(index, 'intervalValue', value || 1)}
                                      className={`w-16 text-sm ${objectiveErrors[index]?.intervalValue ? 'border-red-500' : ''}`}
                                    />
                                    <Select
                                      value={objective.intervalUnit}
                                      onValueChange={(value) => updateFormObjective(index, 'intervalUnit', value)}
                                    >
                                      <SelectTrigger className={`w-20 text-sm ${objectiveErrors[index]?.intervalUnit ? 'border-red-500' : ''}`}>
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="seconds">{t('common.sec')}</SelectItem>
                                        <SelectItem value="minutes">{t('common.min')}</SelectItem>
                                        <SelectItem value="hours">{t('common.hr')}</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  {(objectiveErrors[index]?.intervalValue || objectiveErrors[index]?.intervalUnit) && (
                                    <p className="text-xs text-red-600 mt-1">
                                      {objectiveErrors[index]?.intervalValue || objectiveErrors[index]?.intervalUnit}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </CardContent>
                    </Card>
                  ) : null}

                  <div className="flex justify-end space-x-2 pt-4 border-t">
                    <Button type="button" variant="outline" onClick={resetForm}>
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={isLoading || (!editingProfile && (formObjectives.length === 0 || Object.keys(objectiveErrors).length > 0))}
                    >
                      {isLoading ? "Saving..." : editingProfile ? "Update Profile" : "Create Profile"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        
        <CardContent>
          {/* Search and Filters */}
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 mb-6">
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t('slaProfiles.searchPlaceholder')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 w-[200px]"
              />
            </div>
            
            <div className="flex gap-3">
              <div className="space-y-1">
                <Label className="text-xs font-medium text-gray-600">{t('slaProfiles.filterByCategory')}</Label>
                <Select value={filterCategory} onValueChange={setFilterCategory}>
                  <SelectTrigger className="w-[160px]">
                    <Tag className="h-4 w-4 mr-2 text-purple-500" />
                    <SelectValue placeholder={t('slaProfiles.filterByCategory')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t('resourceProfiles.table.actions') /* reuse generic */}</SelectItem>
                    <SelectItem value={SLAProfileCategory.HighPerformance}>{t('category.HighPerformance')}</SelectItem>
                    <SelectItem value={SLAProfileCategory.Standard}>{t('category.Standard')}</SelectItem>
                    <SelectItem value={SLAProfileCategory.IoTOptimized}>{t('category.IoTOptimized')}</SelectItem>
                    <SelectItem value={SLAProfileCategory.MissionCritical}>{t('category.MissionCritical')}</SelectItem>
                    <SelectItem value={SLAProfileCategory.MassiveConnectivity}>{t('category.MassiveConnectivity')}</SelectItem>
                    <SelectItem value={SLAProfileCategory.LatencySensitive}>{t('category.LatencySensitive')}</SelectItem>
                    <SelectItem value={SLAProfileCategory.BandwidthIntensive}>{t('category.BandwidthIntensive')}</SelectItem>
                    <SelectItem value={SLAProfileCategory.SecureComm}>{t('category.SecureComm')}</SelectItem>
                    <SelectItem value={SLAProfileCategory.Vehicular}>{t('category.Vehicular')}</SelectItem>
                    <SelectItem value={SLAProfileCategory.RemoteControl}>{t('category.RemoteControl')}</SelectItem>
                    <SelectItem value={SLAProfileCategory.EnergyEfficient}>{t('category.EnergyEfficient')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium text-gray-600">{t('slaProfiles.filterByStatus')}</Label>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-[140px]">
                    <CheckCircle className="h-4 w-4 mr-2 text-green-500" />
                    <SelectValue placeholder={t('slaProfiles.filterByStatus')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value={SlaProfileStatus.ACTIVE}>{t('status.ACTIVE')}</SelectItem>
                    <SelectItem value={SlaProfileStatus.INACTIVE}>{t('status.INACTIVE')}</SelectItem>
                    <SelectItem value={SlaProfileStatus.DEPRECATED}>{t('status.DEPRECATED')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>



          {/* Table */}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Profile</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Objectives</TableHead>
                <TableHead>Adjustment Frequency</TableHead>
                <TableHead>Usage</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProfiles.map((profile) => (
                <TableRow key={profile.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{profile.name}</div>
                      <div className="text-xs text-gray-400 mt-1" title={profile.id}>ID: {profile.id.substring(0, 8)}...</div>
                      <div className="text-xs text-gray-400 mt-1">Created: {profile.createdAt}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={getCategoryColor(profile.category)}>
                      <div className="flex items-center space-x-1">
                        {getCategoryIcon(profile.category)}
                        <span>{getCategoryDisplayName(profile.category)}</span>
                      </div>
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      <Badge variant="outline" className="text-xs">
                        {profileObjectivesCount[profile.id] || 0} objectives
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewObjectives(profile.id)}
                        className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        View Details
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-center">
                      <div className="text-sm font-medium">{formatAdjustmentFrequency(profile.adjustmentFrequency)}</div>
                      <div className="text-xs text-gray-500">frequency</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-center">
                      <div className="text-lg font-semibold">{profileUsage[profile.id] || 0}</div>
                      <div className="text-xs text-gray-500">slices</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge 
                      className={`${
                        profile.status === SlaProfileStatus.ACTIVE 
                          ? "bg-green-100 text-green-800 border-green-200"
                          : profile.status === SlaProfileStatus.INACTIVE
                          ? "bg-orange-100 text-orange-800 border-orange-200"
                          : "bg-red-100 text-red-800 border-red-200"
                      } text-sm px-3 py-1`}
                    >
                      {profile.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end space-x-1">
                      <Button variant="ghost" size="sm" onClick={() => handleDuplicate(profile)}>
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(profile)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteClick(profile)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filteredProfiles.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                    No SLA profiles found. Create your first profile to get started.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Objectives Dialog */}
      <Dialog open={isObjectivesDialogOpen} onOpenChange={(open) => {
        setIsObjectivesDialogOpen(open)
        if (!open) {
          // Clear objectives when dialog closes
          setObjectives([])
          setSelectedProfileId(null)
        }
      }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>SLA Objectives</DialogTitle>
            <DialogDescription>
              {selectedProfileId && `Objectives for ${profiles.find(p => p.id === selectedProfileId)?.name || 'Profile'}`}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {selectedProfileId && (
              <div className="flex justify-end">
                <Button 
                  onClick={() => handleAddObjectiveToProfile(selectedProfileId)}
                  size="sm"
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Objective
                </Button>
              </div>
            )}
            {selectedProfileId && getObjectivesByProfileId(selectedProfileId).length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Metric</TableHead>
                    <TableHead>Target Value</TableHead>
                    <TableHead>Measurement Interval</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {getObjectivesByProfileId(selectedProfileId).map((objective) => {
                    const isEditing = editingObjectiveId === objective.id
                    const editData = editingObjectiveData[objective.id]
                    
                    return (
                      <TableRow key={objective.id}>
                        <TableCell>
                          {isEditing ? (
                            <Input
                              value={editData?.metricName || ''}
                              onChange={(e) => updateEditingObjective(objective.id, 'metricName', e.target.value)}
                              placeholder="Metric name"
                              className="text-sm"
                            />
                          ) : (
                            <div className="font-medium">{objective.metricName}</div>
                          )}
                        </TableCell>
                        <TableCell>
                          {isEditing ? (
                            <div className="flex items-center space-x-2">
                              <NumberInput
                                min={0.001}
                                step={0.001}
                                value={editData?.targetValue}
                                onChange={(value) => {
                                  if (value !== undefined && value >= 0) {
                                    updateEditingObjective(objective.id, 'targetValue', value)
                                  }
                                }}
                                placeholder="Value"
                                className="text-sm w-20"
                              />
                              <Input
                                value={editData?.unit || ''}
                                onChange={(e) => updateEditingObjective(objective.id, 'unit', e.target.value)}
                                placeholder="Unit"
                                className="text-sm w-16"
                              />
                            </div>
                          ) : (
                            <div className="flex items-center space-x-1">
                              <span className="font-semibold">{objective.targetValue.toLocaleString()}</span>
                              <span className="text-sm text-gray-500">{objective.unit}</span>
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          {isEditing ? (
                            <div className="flex items-center space-x-1">
                              <span className="text-sm text-gray-600">Every</span>
                              <NumberInput
                                min={1}
                                step={1}
                                value={editData?.intervalValue}
                                onChange={(value) => {
                                  if (value !== undefined && value >= 1) {
                                    updateEditingObjective(objective.id, 'intervalValue', value)
                                  }
                                }}
                                className="text-sm w-16"
                              />
                              <Select
                                value={editData?.intervalUnit || 'minutes'}
                                onValueChange={(value) => updateEditingObjective(objective.id, 'intervalUnit', value)}
                              >
                                <SelectTrigger className="text-sm w-24">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="seconds">sec</SelectItem>
                                  <SelectItem value="minutes">min</SelectItem>
                                  <SelectItem value="hours">hr</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          ) : (
                            <div className="text-sm text-gray-600">
                              Every {(() => {
                                const interval = parseIso8601ToInterval(objective.measurementInterval)
                                const unitMap = {
                                  'seconds': 'sec',
                                  'minutes': 'min',
                                  'hours': 'hr'
                                }
                                return `${interval.value} ${unitMap[interval.unit as keyof typeof unitMap] || interval.unit}`
                              })()}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {isEditing ? (
                            <div className="flex justify-end space-x-1">
                              <Button
                                size="sm"
                                onClick={() => handleSaveObjective(objective.id)}
                                className="bg-green-600 hover:bg-green-700"
                              >
                                Save
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={handleCancelEdit}
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <div className="flex justify-end space-x-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleEditObjective(objective)}
                                className="text-blue-600 hover:text-blue-700"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDeleteObjective(objective.id)}
                                className="text-red-600 hover:text-red-700"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-8">
                <div className="text-gray-500 mb-4">No objectives found for this profile.</div>
                <Button 
                  onClick={() => handleAddObjectiveToProfile(selectedProfileId!)}
                  size="sm"
                  variant="outline"
                  className="border-dashed"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add First Objective
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Objective Dialog */}
      <Dialog open={isAddObjectiveDialogOpen} onOpenChange={setIsAddObjectiveDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Objective</DialogTitle>
            <DialogDescription>
              Add a new performance objective to the selected SLA profile.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="metricName">Metric Name *</Label>
              <Input
                id="metricName"
                value={newObjective.metricName}
                onChange={(e) => setNewObjective({...newObjective, metricName: e.target.value})}
                placeholder="e.g., Latency"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="metricType">Metric Type *</Label>
              <Select 
                value={newObjective.metricType || ""} 
                onValueChange={(value) => {
                  setNewObjective({
                    ...newObjective, 
                    metricType: value as MetricType,
                    unit: "" // Clear unit when metric type changes
                  })
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select metric type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={MetricType.LATENCY}>Latency</SelectItem>
                  <SelectItem value={MetricType.JITTER}>Jitter</SelectItem>
                  <SelectItem value={MetricType.ONE_WAY_DELAY}>One Way Delay</SelectItem>
                  <SelectItem value={MetricType.ROUND_TRIP_TIME}>Round Trip Time</SelectItem>
                  <SelectItem value={MetricType.TRANSMISSION_DELAY}>Transmission Delay</SelectItem>
                  <SelectItem value={MetricType.THROUGHPUT}>Throughput</SelectItem>
                  <SelectItem value={MetricType.BANDWIDTH}>Bandwidth</SelectItem>
                  <SelectItem value={MetricType.DATA_RATE}>Data Rate</SelectItem>
                  <SelectItem value={MetricType.AVAILABILITY}>Availability</SelectItem>
                  <SelectItem value={MetricType.RELIABILITY}>Reliability</SelectItem>
                  <SelectItem value={MetricType.UPTIME}>Uptime</SelectItem>
                  <SelectItem value={MetricType.FAILURE_RATE}>Failure Rate</SelectItem>
                  <SelectItem value={MetricType.PACKET_LOSS_RATE}>Packet Loss Rate</SelectItem>
                  <SelectItem value={MetricType.DUPLICATION_RATE}>Duplication Rate</SelectItem>
                  <SelectItem value={MetricType.OUT_OF_ORDER_RATE}>Out of Order Rate</SelectItem>
                  <SelectItem value={MetricType.BIT_ERROR_RATE}>Bit Error Rate</SelectItem>
                  <SelectItem value={MetricType.MEASUREMENT_ACCURACY}>Measurement Accuracy</SelectItem>
                  <SelectItem value={MetricType.TIMESTAMP_ACCURACY}>Timestamp Accuracy</SelectItem>
                  <SelectItem value={MetricType.SERVICE_STABILITY}>Service Stability</SelectItem>
                  <SelectItem value={MetricType.VARIANCE}>Variance</SelectItem>
                  <SelectItem value={MetricType.MEAN_OPINION_SCORE}>Mean Opinion Score</SelectItem>
                  <SelectItem value={MetricType.FRAME_RATE}>Frame Rate</SelectItem>
                  <SelectItem value={MetricType.CONNECTION_SETUP_TIME}>Connection Setup Time</SelectItem>
                  <SelectItem value={MetricType.SESSION_CONTINUITY}>Session Continuity</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="targetValue">Target Value *</Label>
                <NumberInput
                  id="targetValue"
                  min={0.001}
                  step={0.001}
                  value={newObjective.targetValue}
                  onChange={(value) => {
                    if (value !== undefined && value >= 0) {
                      setNewObjective({...newObjective, targetValue: value})
                    }
                  }}
                  placeholder="e.g., 10"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="unit">Unit *</Label>
                <Select
                  value={newObjective.unit}
                  onValueChange={(value) => setNewObjective({...newObjective, unit: value})}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select unit" />
                  </SelectTrigger>
                  <SelectContent>
                    {getUnitOptions(newObjective.metricType || "").map((unit) => (
                      <SelectItem key={unit} value={unit}>
                        {unit}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="measurementInterval">Measurement Interval *</Label>
              <div className="flex gap-2">
                <NumberInput
                  min={1}
                  step={1}
                  value={newObjective.intervalValue}
                  onChange={(value) => {
                    if (value === undefined) {
                      const measurementInterval = intervalToIso8601(1, newObjective.intervalUnit)
                      setNewObjective({
                        ...newObjective, 
                        intervalValue: 1,
                        measurementInterval: measurementInterval
                      })
                    } else {
                        const finalValue = Math.max(1, value)
                        const measurementInterval = intervalToIso8601(finalValue, newObjective.intervalUnit)
                        setNewObjective({
                          ...newObjective, 
                          intervalValue: finalValue,
                          measurementInterval: measurementInterval
                        })
                    }
                  }}
                  placeholder="1"
                  className="flex-1"
                  required
                />
                <Select 
                  value={newObjective.intervalUnit} 
                  onValueChange={(value) => {
                    const measurementInterval = intervalToIso8601(newObjective.intervalValue, value)
                    setNewObjective({
                      ...newObjective, 
                      intervalUnit: value,
                      measurementInterval: measurementInterval
                    })
                  }}
                >
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="seconds">seconds</SelectItem>
                    <SelectItem value="minutes">minutes</SelectItem>
                    <SelectItem value="hours">hours</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsAddObjectiveDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleSaveNewObjective} className="bg-blue-600 hover:bg-blue-700">
              Add Objective
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Objective Confirmation Dialog */}
      <AlertDialog open={isDeleteObjectiveDialogOpen} onOpenChange={setIsDeleteObjectiveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete SLA Objective</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this SLA objective? 
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => {
              setIsDeleteObjectiveDialogOpen(false)
              setConfirmDeleteObjectiveId(null)
            }}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteObjective}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Delete Objective
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Profile Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete SLA Profile</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the SLA profile "{profileToDelete?.name}"? 
              This action cannot be undone and may affect any network slices using this profile.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => {
              setIsDeleteDialogOpen(false)
              setProfileToDelete(null)
            }}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Delete Profile
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Deactivation Dialog */}
      <AlertDialog open={isDeactivationDialogOpen} onOpenChange={setIsDeactivationDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate SLA Profile</AlertDialogTitle>
            <AlertDialogDescription>
              {profileToDeactivate && (
                <>
                  <p className="mb-2">
                    You are about to deactivate the SLA profile "{profileToDeactivate.name}".
                  </p>
                  <p className="mb-2">
                    <strong>{affectedSlices.length} slice(s)</strong> are currently using this profile.
                  </p>
                  <p>What would you like to do with the affected slices?</p>
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col space-y-2 sm:flex-row sm:space-y-0 sm:space-x-2">
            <AlertDialogCancel onClick={() => setIsDeactivationDialogOpen(false)}>
              Cancel
            </AlertDialogCancel>
            <Button
              onClick={() => handleDeactivationChoice("manual")}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              Select New Profile
            </Button>
            <Button
              onClick={() => handleDeactivationChoice("force")}
              variant="destructive"
            >
              Deactivate
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

             {/* Validation Error Dialog */}
       <AlertDialog open={isValidationDialogOpen} onOpenChange={setIsValidationDialogOpen}>
         <AlertDialogContent className="max-w-lg">
           <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-3 text-lg">
               <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                 <X className="w-6 h-6 text-red-600" />
               </div>
                <span className="font-semibold">{t('validation.formTitle')}</span>
             </AlertDialogTitle>
             <AlertDialogDescription className="text-left mt-4">
               <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
                 <div className="flex items-center gap-2">
                   <AlertTriangle className="w-5 h-5 text-amber-600" />
                    <span className="text-sm font-medium text-amber-800">{t('validation.formHint')}</span>
                 </div>
               </div>
                <p className="mb-3 text-gray-700 font-medium">{t('validation.fieldsNeedAttention')}</p>
               <div className="space-y-2 max-h-64 overflow-y-auto border rounded-lg p-3 bg-gray-50">
                 {validationErrors.map((error, index) => (
                   <div key={index} className="flex items-start gap-3 p-3 bg-white rounded-md border border-red-200 shadow-sm">
                     <div className="w-3 h-3 bg-red-500 rounded-full mt-1.5 flex-shrink-0"></div>
                     <span className="text-sm text-red-700 leading-relaxed">{error}</span>
                   </div>
                 ))}
               </div>
             </AlertDialogDescription>
           </AlertDialogHeader>
            <AlertDialogFooter className="mt-6">
             <AlertDialogAction 
               onClick={() => setIsValidationDialogOpen(false)}
               className="bg-red-600 hover:bg-red-700 text-white px-8 py-2 font-medium"
             >
                {t('validation.okButton')}
             </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Profile Selector */}
      <ProfileSelector
        isOpen={isProfileSelectorOpen}
        onClose={() => {
          setIsProfileSelectorOpen(false)
          setProfileToDeactivate(null)
          setAffectedSlices([])
        }}
        onSelect={handleProfileSelection}
        profiles={availableProfiles}
        currentProfile={profileToDeactivate}
        affectedSlices={affectedSlices}
        title="Select New SLA Profile"
        message={`Choose a new SLA profile for ${affectedSlices.length} affected slice(s):`}
      />
    </div>
  )
}

export default SLAProfiles 