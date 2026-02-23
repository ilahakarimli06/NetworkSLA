"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { NumberInput } from "../ui/number-input"
import { Label } from "../ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select"
import { useToast } from "../ui/use-toast"
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card"
import { Trash2, Plus } from "lucide-react"
import { ConfirmDialog } from "../ui/confirm-dialog"
import type { CreateSlaProfileDto, UpdateSlaProfileDto, SLAProfileCategory } from "../../types/api"
import { SlaProfileStatus, MetricType, ObjectiveStatus } from "../../types/api"
import { slaProfilesApi } from "../../api/slaProfiles"
import { getUnitOptions } from "../../lib/metricUtils"

const objectiveSchema = z.object({
  metricName: z.string().min(1, "Metric name is required").max(100),
  targetValue: z.number().min(0, "Target value must be non-negative"),
  unit: z.string().min(1, "Unit is required").max(20),
  measurementInterval: z.string().optional(),
})

const slaProfileSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name cannot exceed 100 characters"),
  category: z.enum(["HighPerformance", "Standard", "IoTOptimized", "MissionCritical", "MassiveConnectivity", "LatencySensitive", "BandwidthIntensive", "SecureComm", "Vehicular", "RemoteControl", "EnergyEfficient"]).optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "DEPRECATED"]).optional(),
  adjustmentFrequency: z.string().min(1, "Adjustment frequency is required"),
  objectives: z.array(objectiveSchema).optional(),
})

type SlaProfileFormData = z.infer<typeof slaProfileSchema>

interface CreateProfileFormProps {
  profile?: any
  onSuccess: () => void
  onCancel: () => void
}

export function CreateProfileForm({ profile, onSuccess, onCancel }: CreateProfileFormProps) {
  const [loading, setLoading] = useState(false)
  const [nameError, setNameError] = useState<string>("")
  const [showStatusConfirm, setShowStatusConfirm] = useState(false)
  const [pendingStatusChange, setPendingStatusChange] = useState<SlaProfileStatus | null>(null)
  const [objectives, setObjectives] = useState<Array<{
    metricName: string;
    targetValue: number | undefined;
    unit: string;
    measurementInterval: string;
    intervalValue: number | undefined;
    intervalUnit: string;
    metricType: MetricType | undefined;
  }>>([])
  
  // Negative value warnings state for objectives
  const [negativeWarnings, setNegativeWarnings] = useState<{
    [objectiveIndex: number]: {
      targetValue: boolean;
      intervalValue: boolean;
    };
  }>({})
  // Cache unit options computed on metric type change and control opening of unit select
  const [unitOptionsMap, setUnitOptionsMap] = useState<{[index: number]: string[]}>({})
  const [unitOpenMap, setUnitOpenMap] = useState<{[index: number]: boolean}>({})

  const handleMetricTypeChange = (index: number, value: MetricType) => {
    // Update metricType and clear unit for this objective
    const updated = objectives.map((obj, i) => {
      if (i === index) {
        return { ...obj, metricType: value as MetricType, unit: '' }
      }
      return obj
    })
    setObjectives(updated)

    // Compute unit options immediately from the selected metric type
    const options = getUnitOptions(value as unknown as string)
    setUnitOptionsMap(prev => ({ ...prev, [index]: options }))
    // Open unit dropdown so user can select quickly
    setUnitOpenMap(prev => ({ ...prev, [index]: true }))
  }
  
  const { toast } = useToast()

  // Debug effect to monitor objectives state changes
  useEffect(() => {
    console.log("Objectives state changed:", objectives)
  }, [objectives])

  const intervalToIso8601 = (value: number, unit: string): string => {
    // Ensure value is a valid positive number
    if (value === undefined || value === null || typeof value !== 'number' || isNaN(value) || value <= 0) {
      throw new Error(`Invalid interval value: ${value}`);
    }
    
    switch (unit) {
      case "seconds":
        return `PT${value}S`
      case "minutes":
        return `PT${value}M`
      case "hours":
        return `PT${value}H`
      default:
        throw new Error(`Invalid interval unit: ${unit}`);
    }
  }

  // Helper function to check negative values for objectives
  const checkNegativeValue = (objectiveIndex: number, fieldName: 'targetValue' | 'intervalValue', value: string) => {
    const numValue = parseFloat(value);
    const isNegative = !isNaN(numValue) && numValue < 0;
    const isZero = !isNaN(numValue) && numValue === 0;
    const isInvalid = isNegative || isZero;
    
    setNegativeWarnings(prev => ({
      ...prev,
      [objectiveIndex]: {
        ...prev[objectiveIndex],
        [fieldName]: isInvalid
      }
    }));
    
    return isInvalid;
  }

  const checkNameAvailability = async (name: string) => {
    if (!name.trim()) {
      setNameError("")
      return
    }

    try {
      const existingProfiles = await slaProfilesApi.getAll()
      const duplicateName = existingProfiles.find(p => 
        p.name.toLowerCase() === name.toLowerCase() && 
        (!profile?.id || p.id !== profile.id)
      )
      
      if (duplicateName) {
        setNameError("A profile with this name already exists")
      } else {
        setNameError("")
      }
    } catch (error) {
      // Don't show error for real-time validation
      setNameError("")
    }
  }

  // Clear name error when editing an existing profile
  useEffect(() => {
    if (profile?.id) {
      setNameError("")
    }
  }, [profile])

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<SlaProfileFormData>({
    resolver: zodResolver(slaProfileSchema),
    defaultValues: {
      name: profile?.name || "",
      category: profile?.category || "Standard",
      adjustmentFrequency: profile?.adjustmentFrequency || "PT5M",
      objectives: [],
    },
  })



  const addObjective = () => {
    const newIndex = objectives.length;
    console.log("Adding new objective at index:", newIndex)
    setObjectives([...objectives, {
      metricName: "",
      targetValue: undefined,
      unit: "",
      measurementInterval: "",
      intervalValue: undefined,
      intervalUnit: "minutes",
      metricType: undefined
    }])
    
    // Initialize warning state for new objective
    setNegativeWarnings(prev => ({
      ...prev,
      [newIndex]: {
        targetValue: false,
        intervalValue: false
      }
    }))
  }

  const removeObjective = (index: number) => {
    setObjectives(objectives.filter((_, i) => i !== index))
    
    // Clean up warning state for removed objective
    setNegativeWarnings(prev => {
      const newWarnings = { ...prev };
      delete newWarnings[index];
      
      // Reindex remaining warnings
      const reindexedWarnings: typeof negativeWarnings = {};
      Object.keys(newWarnings).forEach((key, newIndex) => {
        reindexedWarnings[newIndex] = newWarnings[parseInt(key)];
      });
      
      return reindexedWarnings;
    })
  }

  const updateObjective = (index: number, field: string, value: any) => {
    console.log(`updateObjective called - index: ${index}, field: ${field}, value:`, value)
    
    const updated = objectives.map((obj, i) => {
      if (i === index) {
        const updatedObj = { ...obj, [field]: value }
        console.log(`Updated objective ${index}:`, updatedObj)
        
        // Update measurementInterval when intervalValue or intervalUnit changes
        if (field === 'intervalValue' || field === 'intervalUnit') {
          const intervalValue = field === 'intervalValue' ? value : obj.intervalValue
          const intervalUnit = field === 'intervalUnit' ? value : obj.intervalUnit
          
          // Only update measurementInterval if both values are valid
          if (intervalValue !== undefined && intervalValue !== null && typeof intervalValue === 'number' && !isNaN(intervalValue) && intervalValue > 0 && intervalUnit) {
            updatedObj.measurementInterval = intervalToIso8601(intervalValue, intervalUnit)
          } else {
            updatedObj.measurementInterval = ""
          }
        }
        
        return updatedObj
      }
      return obj
    })
    setObjectives(updated)
  }

  const onSubmit = async (data: SlaProfileFormData) => {
    try {
      setLoading(true)

      // Check for existing name errors (from real-time validation)
      if (nameError) {
        toast({
          title: "Validation Error",
          description: nameError,
          variant: "destructive",
        })
        return
      }

      // Double-check for duplicate profile names
      const existingProfiles = await slaProfilesApi.getAll()
      const duplicateName = existingProfiles.find(p => 
        p.name.toLowerCase() === data.name.toLowerCase() && 
        (!profile?.id || p.id !== profile.id)
      )
      
      if (duplicateName) {
        toast({
          title: "Validation Error",
          description: `A profile with the name "${data.name}" already exists. Please choose a different name.`,
          variant: "destructive",
        })
        return
      }

      if (profile?.id) {
        // Check if trying to change deprecated profile to active/inactive
        if (profile.status === SlaProfileStatus.DEPRECATED && 
            (data.status === SlaProfileStatus.ACTIVE || data.status === SlaProfileStatus.INACTIVE)) {
          toast({
            title: "Invalid Status Change",
            description: "Deprecated profiles cannot be changed to Active or Inactive status.",
            variant: "destructive",
          })
          setLoading(false)
          return
        }
        
        // Update existing profile
        await slaProfilesApi.update(profile.id, data as UpdateSlaProfileDto)
        
        // Show appropriate toast message based on status change
        if (profile.status === SlaProfileStatus.ACTIVE && data.status === SlaProfileStatus.INACTIVE) {
          toast({
            title: "Profile Deactivated",
            description: "SLA profile has been successfully deactivated.",
          })
        } else {
          toast({
            title: "Success",
            description: "SLA profile updated successfully",
          })
        }
      } else {
        // Validate objectives - strict validation, don't filter
        const validationErrors: string[] = []
        
        // Validate adjustment frequency
        if (!data.adjustmentFrequency || !data.adjustmentFrequency.trim()) {
          validationErrors.push("Adjustment frequency is required")
        }
        
        if (objectives.length > 0) {
          objectives.forEach((obj, index) => {
            const objNum = index + 1
            if (!obj.metricName || !obj.metricName.trim()) {
              validationErrors.push(`Objective ${objNum}: Metric name is required`)
            }
            if (!obj.unit || !obj.unit.trim()) {
              validationErrors.push(`Objective ${objNum}: Unit is required`)
            }
            if (obj.targetValue === undefined || obj.targetValue === null || typeof obj.targetValue !== 'number' || obj.targetValue <= 0 || isNaN(obj.targetValue)) {
              validationErrors.push(`Objective ${objNum}: Target value must be a valid number greater than 0`)
            }
            if (obj.intervalValue === undefined || obj.intervalValue === null || typeof obj.intervalValue !== 'number' || obj.intervalValue < 1 || isNaN(obj.intervalValue)) {
              validationErrors.push(`Objective ${objNum}: Interval value must be a valid number at least 1`)
            }
            if (!obj.metricType) {
              validationErrors.push(`Objective ${objNum}: Metric type is required`)
            }
          })
        }

        if (validationErrors.length > 0) {
          toast({
            title: "Validation Error",
            description: validationErrors.join(". "),
            variant: "destructive",
          })
          return
        }

        // Convert objectives to proper format for API
        const apiObjectives = objectives
          .filter(obj => obj.metricType) // Filter out objectives without metricType
          .map(obj => {
            // Ensure all required fields are present and valid
            if (!obj.metricName || !obj.unit || obj.targetValue === undefined || obj.intervalValue === undefined || !obj.metricType) {
              throw new Error(`Objective validation failed: missing required fields`);
            }
            
            // Convert interval to ISO8601 format
            const measurementInterval = intervalToIso8601(obj.intervalValue, obj.intervalUnit);
            
            return {
              metricName: obj.metricName,
              targetValue: obj.targetValue,
              unit: obj.unit,
              measurementInterval: measurementInterval,
              metricType: obj.metricType,
              status: ObjectiveStatus.ACTIVE
            };
          })

        // Create new profile with objectives
        const createData: CreateSlaProfileDto = {
          name: data.name,
          adjustmentFrequency: data.adjustmentFrequency,
          category: data.category as SLAProfileCategory,
          status: data.status as SlaProfileStatus,
          objectives: apiObjectives
        }
        
        console.log("Creating profile with data:", createData) // Debug log
        console.log("API Objectives:", apiObjectives) // Debug objectives
        await slaProfilesApi.create(createData)
        toast({
          title: "Success",
          description: "SLA profile created successfully",
        })
      }

      onSuccess()
    } catch (error) {
      console.error("Error saving profile:", error)
      
      let errorMessage = `Failed to ${profile?.id ? "update" : "create"} SLA profile`;
      if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div>
          <Label htmlFor="name">Profile Name *</Label>
          <Input 
            id="name" 
            {...register("name")} 
            placeholder="Enter SLA profile name"
            onChange={(e) => {
              register("name").onChange(e)
              checkNameAvailability(e.target.value)
            }}
          />
          {errors.name && <p className="text-sm text-red-600 mt-1">{errors.name.message}</p>}
          {nameError && <p className="text-sm text-red-600 mt-1">{nameError}</p>}
        </div>

        <div>
          <Label htmlFor="category">Category</Label>
          <Select onValueChange={(value) => setValue("category", value as any)} defaultValue="Standard">
            <SelectTrigger>
              <SelectValue placeholder="Select SLA profile category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="HighPerformance">High Performance</SelectItem>
              <SelectItem value="Standard">Standard</SelectItem>
              <SelectItem value="IoTOptimized">IoT Optimized</SelectItem>
              <SelectItem value="MissionCritical">Mission Critical</SelectItem>
              <SelectItem value="MassiveConnectivity">Massive Connectivity</SelectItem>
              <SelectItem value="LatencySensitive">Latency Sensitive</SelectItem>
              <SelectItem value="BandwidthIntensive">Bandwidth Intensive</SelectItem>
              <SelectItem value="SecureComm">Secure Communication</SelectItem>
              <SelectItem value="Vehicular">Vehicular</SelectItem>
              <SelectItem value="RemoteControl">Remote Control</SelectItem>
              <SelectItem value="EnergyEfficient">Energy Efficient</SelectItem>
            </SelectContent>
          </Select>
          {errors.category && <p className="text-sm text-red-600 mt-1">{errors.category.message}</p>}
        </div>

        <div>
          <Label htmlFor="status">Status</Label>
          <Select 
            onValueChange={(value) => {
              const newStatus = value as SlaProfileStatus
              
              // Only show confirmation if we're editing and the status is actually changing
              if (profile?.id && newStatus !== profile.status) {
                // Don't allow changing from deprecated to active/inactive
                if (profile.status === SlaProfileStatus.DEPRECATED && 
                    (newStatus === SlaProfileStatus.ACTIVE || newStatus === SlaProfileStatus.INACTIVE)) {
                  toast({
                    title: "Invalid Status Change",
                    description: "Deprecated profiles cannot be changed to Active or Inactive status.",
                    variant: "destructive",
                  })
                  return
                }
                
                // Show confirmation dialog for status changes
                setPendingStatusChange(newStatus)
                setShowStatusConfirm(true)
                return
              }
              
              setValue("status", value as any)
            }} 
            defaultValue={profile?.status || "ACTIVE"}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select SLA profile status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="INACTIVE">Inactive</SelectItem>
              <SelectItem value="DEPRECATED">Deprecated</SelectItem>
            </SelectContent>
          </Select>
          {errors.status && <p className="text-sm text-red-600 mt-1">{errors.status.message}</p>}
        </div>

              <div>
          <Label htmlFor="adjustmentFrequency">Adjustment Frequency *</Label>
          <select 
            {...register("adjustmentFrequency")}
            defaultValue="PT5M"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <option value="PT30S">30 seconds</option>
            <option value="PT1M">1 minute</option>
            <option value="PT5M">5 minutes</option>
            <option value="PT15M">15 minutes</option>
            <option value="PT30M">30 minutes</option>
            <option value="PT1H">1 hour</option>
            <option value="PT2H">2 hours</option>
            <option value="PT6H">6 hours</option>
            <option value="PT12H">12 hours</option>
            <option value="PT24H">24 hours</option>
          </select>
          {errors.adjustmentFrequency && (
            <p className="text-sm text-red-600 mt-1">{errors.adjustmentFrequency.message}</p>
          )}
          <p className="text-xs text-gray-500 mt-1">
            How often adjustments are made to meet SLA objectives
          </p>
        </div>

      {/* Debug: Check profile prop */}
      {console.log("CreateProfileForm - profile prop:", profile, "has id:", !!profile?.id)}
      
      {/* Objectives Section - only show when creating new profile */}
      {!profile?.id ? (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">SLA Objectives</CardTitle>
              <Button type="button" onClick={addObjective} size="sm" variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                Add Objective
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {objectives.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-4">
                No objectives added yet. Click "Add Objective" to create one.
              </p>
            ) : (
              objectives.map((objective, index) => {
                // Ensure intervalValue and intervalUnit exist
                const safeObjective = {
                  ...objective,
                  intervalValue: (objective.intervalValue !== undefined && objective.intervalValue !== null && typeof objective.intervalValue === 'number' && !isNaN(objective.intervalValue)) ? objective.intervalValue : undefined,
                  intervalUnit: objective.intervalUnit || "minutes",
                  targetValue: (objective.targetValue !== undefined && objective.targetValue !== null && typeof objective.targetValue === 'number' && !isNaN(objective.targetValue)) ? objective.targetValue : undefined
                }
                
                // Debug log for safeObjective values
                console.log(`Objective ${index + 1} safeObjective:`, {
                  targetValue: safeObjective.targetValue,
                  intervalValue: safeObjective.intervalValue,
                  targetValueType: typeof safeObjective.targetValue,
                  intervalValueType: typeof safeObjective.intervalValue
                });
                
                // Debug logging for this objective
                console.log(`Objective ${index + 1} - metricType:`, safeObjective.metricType, "unitOptions:", getUnitOptions(safeObjective.metricType || ""))
                
                return (
                <div key={index} className="p-4 border rounded-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-medium">Objective {index + 1}</h4>
                    <Button 
                      type="button" 
                      onClick={() => removeObjective(index)} 
                      size="sm" 
                      variant="ghost"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                    <div>
                      <Label className="text-xs">Metric Name *</Label>
                      <Input
                        value={safeObjective.metricName}
                        onChange={(e) => updateObjective(index, 'metricName', e.target.value)}
                        placeholder="e.g., Latency"
                        required
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Metric Type *</Label>
                      <Select 
                        value={safeObjective.metricType || ""} 
                        onValueChange={(value) => {
                          console.log("Metric type changed to:", value, "for objective", index)
                          handleMetricTypeChange(index, value as MetricType)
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
                    <div>
                      <Label className="text-xs">Target Value *</Label>
                      <NumberInput
                        min={0.001}
                        step={0.001}
                        value={safeObjective.targetValue}
                        onChange={(value) => {
                          updateObjective(index, 'targetValue', value);
                          if (value !== undefined) {
                            checkNegativeValue(index, 'targetValue', value.toString());
                          }
                        }}
                        placeholder="e.g., 10"
                        required
                        className={negativeWarnings[index]?.targetValue ? "border-red-500 focus:border-red-500" : ""}
                      />
                      {negativeWarnings[index]?.targetValue && (
                        <p className="text-xs text-red-600 mt-1">
                          Target value must be greater than 0
                        </p>
                      )}
                    </div>
                    <div>
                      <Label className="text-xs">Unit *</Label>
                      <Select
                        value={safeObjective.unit}
                        onValueChange={(value) => {
                          updateObjective(index, 'unit', value)
                          setUnitOpenMap(prev => ({ ...prev, [index]: false }))
                        }}
                        disabled={(unitOptionsMap[index] ?? getUnitOptions(safeObjective.metricType || "")).length === 0}
                        required
                        open={!!unitOpenMap[index]}
                        onOpenChange={(open) => setUnitOpenMap(prev => ({ ...prev, [index]: open }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select unit" />
                        </SelectTrigger>
                        <SelectContent>
                          {(unitOptionsMap[index] ?? getUnitOptions(safeObjective.metricType || "")).map((unit) => (
                            <SelectItem key={unit} value={unit}>
                              {unit}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">Measurement Interval *</Label>
                      <div className="flex gap-1">
                        <NumberInput
                          min={1}
                          step={1}
                          value={safeObjective.intervalValue}
                          onChange={(value) => {
                            updateObjective(index, 'intervalValue', value);
                            if (value !== undefined) {
                              checkNegativeValue(index, 'intervalValue', value.toString());
                            }
                          }}
                          placeholder="1"
                          className={`flex-1 ${negativeWarnings[index]?.intervalValue ? "border-red-500 focus:border-red-500" : ""}`}
                          required
                        />
                        <Select 
                          value={safeObjective.intervalUnit} 
                          onValueChange={(value) => updateObjective(index, 'intervalUnit', value)}
                        >
                          <SelectTrigger className="w-20">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="seconds">sec</SelectItem>
                            <SelectItem value="minutes">min</SelectItem>
                            <SelectItem value="hours">hr</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      {negativeWarnings[index]?.intervalValue && (
                        <p className="text-xs text-red-600 mt-1">
                          Interval value must be greater than 0
                        </p>
                      )}
                    </div>
                  </div>
                </div>
                )
              })
            )}
          </CardContent>
        </Card>
      ) : null}

      {/* Date fields - only show when editing */}
      {profile?.id && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-200">
          <div>
            <Label htmlFor="createdAt">Created At</Label>
            <Input
              id="createdAt"
              value={profile.createdAt ? new Date(profile.createdAt).toLocaleString() : 'N/A'}
              readOnly
              className="bg-gray-50 cursor-not-allowed"
            />
          </div>
          <div>
            <Label htmlFor="updatedAt">Last Updated</Label>
            <Input
              id="updatedAt"
              value={profile.updatedAt ? new Date(profile.updatedAt).toLocaleString() : 'N/A'}
              readOnly
              className="bg-gray-50 cursor-not-allowed"
            />
          </div>
        </div>
      )}

      <div className="flex justify-end space-x-2 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? "Saving..." : profile?.id ? "Update Profile" : "Create Profile"}
        </Button>
      </div>
    </form>

      {/* Status Change Confirmation Dialog */}
      <ConfirmDialog
        open={showStatusConfirm}
        onOpenChange={setShowStatusConfirm}
        title="Confirm Status Change"
        description={`Are you sure you want to change the status from "${profile?.status}" to "${pendingStatusChange}"? This action will update the profile immediately.`}
        onConfirm={() => {
          if (pendingStatusChange) {
            setValue("status", pendingStatusChange as any)
            setPendingStatusChange(null)
            setShowStatusConfirm(false)
          }
        }}
        cancelText="Cancel"
        confirmText="Confirm Change"
        variant="default"
      />
    </>
  )
}
