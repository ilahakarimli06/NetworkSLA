"use client"

import { useState, useEffect, useRef } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { Label } from "../ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card"
import { Switch } from "../ui/switch"
import { Separator } from "../ui/separator"
import { Badge } from "../ui/badge"
import { Trash2, Plus, Settings, Zap, Shield, Network, ArrowLeft, X, Info, Users, Activity, Clock, Droplets, Target, AlertTriangle, Loader2 } from 'lucide-react'
import { useToast } from "../../hooks/use-toast"
import { networkSlicesApi } from "../../api/networkSlices"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog"

// Generate Requirements Types (local definitions)
interface SimplifiedAutoDetectionResultsDto {
  predictedUserCount: number
  isolation: string
  scheduler: string
}

interface GenerateRequirementsRequestDto {
  sliceName: string
  detectedApplicationType?: string
  detectedSliceType?: string
  userPrompt: string
  autoDetectionResults?: SimplifiedAutoDetectionResultsDto
}

interface MetricResultDto {
  metric_type: string
  target_value: number
  unit: string
  measurement_interval: string
  metric_name?: string
  direction?: string
  source_hint?: string
  justification?: string
  confidence?: string
}

interface GenerateRequirementsResponseDto {
  selected_metrics: MetricResultDto[]
  error_message?: string
  profile_matching_performed?: boolean
  profile_matching_results?: any
}
import { slaProfilesApi, slaObjectivesApi } from "../../api/slaProfiles"
import { Status } from "../../types/api"
import { ConfirmDialog } from "../ui/confirm-dialog"

// Schema validation
const hybridSliceSchema = z.object({
  // Required fields (Simple Mode)
  name: z.string().min(1, "Name is required"),
  sliceServiceType: z.number().min(0).max(255).nullish(),
  sliceDifferentiator: z.string().optional(),
  slaProfileId: z.string().nullish(), // Made optional to match backend
  
  // Advanced mode flag
  isAdvancedMode: z.boolean(),
  
  // Initial status selection (optional)
  status: z.enum(["Draft", "Active"]).optional(),
  
  // Rule-based NF Instance Selection
  applicationType: z.string().optional(),
  
  // Optional advanced parameters
  bandwidthMhz: z.number().nullish(),
  gbrKbps: z.number().nullish(),
  mbrKbps: z.number().nullish(),
  latencyRequirementMs: z.number().nullish(),
  reliability: z.number().min(0, "Reliability cannot be less than 0").max(99.9999999999999, "Reliability must be less than 100").nullish(),
  packetLossRate: z.number().nullish(),
  priority: z.enum(["Level1", "Level2", "Level3"]).optional(),
  isolation: z.enum(["Shared", "Soft", "Hard"]).optional(),
  trafficProfile: z.enum(["eMBB", "URLLC", "mMTC"]).optional(),
  scheduler: z.enum(["WeightedRoundRobin", "RoundRobin", "ProportionalFair"]).optional(),
  chargingPolicy: z.enum(["Subscription", "UsageBased", "FlatRate", "Prepaid", "Postpaid"]).optional(),
  userCount: z.number().nullish(),
  coverageAreas: z.array(z.string()).optional().refine((areas) => {
    if (!areas || areas.length === 0) return true; // Allow empty for draft slices
    // Validate that all areas are valid Turkish cities
    const validCities = [
      "Adana", "Adıyaman", "Afyonkarahisar", "Ağrı", "Amasya", "Ankara", "Antalya", "Artvin", "Aydın", "Balıkesir",
      "Bilecik", "Bingöl", "Bitlis", "Bolu", "Burdur", "Bursa", "Çanakkale", "Çankırı", "Çorum", "Denizli",
      "Diyarbakır", "Düzce", "Edirne", "Elazığ", "Erzincan", "Erzurum", "Eskişehir", "Gaziantep", "Giresun", "Gümüşhane",
      "Hakkâri", "Hatay", "Iğdır", "Isparta", "İstanbul", "İzmir", "Kahramanmaraş", "Karabük", "Karaman", "Kars",
      "Kastamonu", "Kayseri", "Kırıkkale", "Kırklareli", "Kırşehir", "Kilis", "Kocaeli", "Konya", "Kütahya", "Malatya",
      "Manisa", "Mardin", "Mersin", "Muğla", "Muş", "Nevşehir", "Niğde", "Ordu", "Osmaniye", "Rize",
      "Sakarya", "Samsun", "Siirt", "Sinop", "Sivas", "Şanlıurfa", "Şırnak", "Tekirdağ", "Tokat", "Trabzon",
      "Tunceli", "Uşak", "Van", "Yalova", "Yozgat", "Zonguldak"
    ];
    return areas.every(city => validCities.includes(city));
  }, {
    message: "All coverage areas must be valid Turkish cities"
  }), // Made optional - only required for active slices
}).refine((data) => {
  // MBR >= GBR validation
  if (data.gbrKbps && data.mbrKbps && data.mbrKbps < data.gbrKbps) {
    return false;
  }
  return true;
}, {
  message: "MBR (Maximum Bit Rate) must be greater than or equal to GBR (Guaranteed Bit Rate)",
  path: ["mbrKbps"]
}).refine((data) => {
  // Bandwidth validation - must be positive if provided
  if (data.bandwidthMhz && data.bandwidthMhz <= 0) {
    return false;
  }
  return true;
}, {
  message: "Bandwidth must be greater than 0",
  path: ["bandwidthMhz"]
}).refine((data) => {
  // GBR validation - must be positive if provided
  if (data.gbrKbps && data.gbrKbps <= 0) {
    return false;
  }
  return true;
}, {
  message: "GBR (Guaranteed Bit Rate) must be greater than 0",
  path: ["gbrKbps"]
}).refine((data) => {
  // MBR validation - must be positive if provided
  if (data.mbrKbps && data.mbrKbps <= 0) {
    return false;
  }
  return true;
}, {
  message: "MBR (Maximum Bit Rate) must be greater than 0",
  path: ["mbrKbps"]
}).refine((data) => {
  // Latency validation - must be positive if provided
  if (data.latencyRequirementMs && data.latencyRequirementMs <= 0) {
    return false;
  }
  return true;
}, {
  message: "Latency requirement must be greater than 0",
  path: ["latencyRequirementMs"]
}).refine((data) => {
  // Reliability + Packet Loss Rate validation with threshold (like backend logic)
  // DISABLED - Validation commented out
  /*
  if (data.reliability && data.packetLossRate) {
    const expectedPacketLoss = 100 - data.reliability;
    const toleranceLimit = expectedPacketLoss * 1.5; // 50% tolerance like backend logic
    const maxAllowedCombined = 100 + toleranceLimit;
    
    if ((data.reliability + data.packetLossRate) > maxAllowedCombined) {
      return false;
    }
  }
  */
  return true;
}, {
  message: "Reliability and Packet Loss Rate combined cannot exceed threshold (100% + 50% tolerance)",
  path: ["packetLossRate"]
})

type HybridSliceFormData = z.infer<typeof hybridSliceSchema>

// NfCapacity interface removed - rule-based NF instance selection is used instead

interface CreateHybridSliceFormProps {
  onSuccess: () => void
  onCancel: () => void
}

export default function CreateHybridSliceForm({ onSuccess, onCancel }: CreateHybridSliceFormProps) {
  const [loading, setLoading] = useState(false)
  const [showDraftConfirm, setShowDraftConfirm] = useState(false)
  const [showActiveConfirm, setShowActiveConfirm] = useState(false)
  const { toast } = useToast()
  const [slaProfiles, setSlaProfiles] = useState<any[]>([])
  const [slaObjectives, setSlaObjectives] = useState<any[]>([])
  const [applicationTypes, setApplicationTypes] = useState<string[]>([])
  const [turkishCities, setTurkishCities] = useState<string[]>([])
  const [selectedCities, setSelectedCities] = useState<string[]>([])
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [selectedStatus, setSelectedStatus] = useState<Status>(Status.Draft)
  const [showAdvanced, setShowAdvanced] = useState(false)
  
  // Auto-defaults state
  const [autoDefaults, setAutoDefaults] = useState<any>(null)
  const [autoDefaultsLoading, setAutoDefaultsLoading] = useState(false)
  const [showAutoDefaults, setShowAutoDefaults] = useState(false)
  
  // NF Instance state
  const [nfInstances, setNfInstances] = useState<any>(null)
  const [nfInstancesLoading, setNfInstancesLoading] = useState(false)
  
  // Generate Requirements state
  const [userPrompt, setUserPrompt] = useState<string>("")
  const [isGeneratingRequirements, setIsGeneratingRequirements] = useState(false)
  const [generatedRequirements, setGeneratedRequirements] = useState<any>(null)
  
  // Profile matching state
  const [showProfileMatching, setShowProfileMatching] = useState(false)
  const [profileMatchingResults, setProfileMatchingResults] = useState<any>(null)
  const [isProfileMatchingInProgress, setIsProfileMatchingInProgress] = useState(false)
  
  // Profile creation confirmation state
  const [pendingProfileData, setPendingProfileData] = useState<any>(null)
  const [showProfileConfirmation, setShowProfileConfirmation] = useState(false)
  const [isCreatingProfile, setIsCreatingProfile] = useState(false)
  
  // Local state for auto-filled values to force UI update
  const [autoFilledApplicationType, setAutoFilledApplicationType] = useState<string>("")
  const [autoFilledSliceServiceType, setAutoFilledSliceServiceType] = useState<number | undefined>(undefined)
  
  // Helper function to determine adjustment frequency based on metric types
  const determineAdjustmentFrequency = (metrics: MetricResultDto[]): string => {
    // Check if any metric has very frequent measurements (e.g., PT1M = 1 minute)
    const hasFrequentMetrics = metrics.some(metric => 
      metric.measurement_interval === 'PT1M' || 
      metric.measurement_interval === 'PT5M'
    )
    
    // Check if any metric has daily measurements
    const hasDailyMetrics = metrics.some(metric => 
      metric.measurement_interval === 'P1D'
    )
    
    // Check if any metric has hourly measurements
    const hasHourlyMetrics = metrics.some(metric => 
      metric.measurement_interval === 'PT1H'
    )
    
    if (hasFrequentMetrics) {
      return 'PT1H' // 1 hour - for frequent metrics
    } else if (hasHourlyMetrics) {
      return 'PT6H' // 6 hours - for hourly metrics
    } else if (hasDailyMetrics) {
      return 'P1D' // 1 day - for daily metrics
    } else {
      return 'PT1H' // Default to 1 hour
    }
  }
  
  // Helper function to map metric type string to MetricType enum
  const mapMetricType = (metricType: string): string => {
    // Map common metric types to enum values
    const metricTypeMap: { [key: string]: string } = {
      'LATENCY': 'LATENCY',
      'AVAILABILITY': 'AVAILABILITY',
      'FAILURE_RATE': 'FAILURE_RATE',
      'DATA_RATE': 'DATA_RATE',
      'CONNECTION_SETUP_TIME': 'CONNECTION_SETUP_TIME',
      'THROUGHPUT': 'THROUGHPUT',
      'BANDWIDTH': 'BANDWIDTH',
      'RELIABILITY': 'RELIABILITY',
      'PACKET_LOSS_RATE': 'PACKET_LOSS_RATE',
      'JITTER': 'JITTER',
      'ONE_WAY_DELAY': 'ONE_WAY_DELAY',
      'ROUND_TRIP_TIME': 'ROUND_TRIP_TIME',
      'TRANSMISSION_DELAY': 'TRANSMISSION_DELAY',
      'UPTIME': 'UPTIME',
      'MEAN_OPINION_SCORE': 'MEAN_OPINION_SCORE',
      'FRAME_RATE': 'FRAME_RATE',
      'SESSION_CONTINUITY': 'SESSION_CONTINUITY'
    }
    
    return metricTypeMap[metricType.toUpperCase()] || 'LATENCY' // Default to LATENCY if unknown
  }

  // GBR/MBR validation state
  const [gbrMbrValidationLoading, setGbrMbrValidationLoading] = useState(false)
  const [gbrMbrLimits, setGbrMbrLimits] = useState<any>(null)

  // Name validation state

  const [isNameTaken, setIsNameTaken] = useState(false)
  const [nameCheckDebounce, setNameCheckDebounce] = useState<NodeJS.Timeout | null>(null)
  
  // Manual form state for validation
  const [formName, setFormName] = useState("")
  const [formServiceType, setFormServiceType] = useState<number | undefined>(undefined) // No default value
  
  // Custom validation state
  const [customErrors, setCustomErrors] = useState<{
    mbrKbps?: string;
    bandwidthMhz?: string;
    gbrKbps?: string;
    latencyRequirementMs?: string;
    packetLossRate?: string;
  }>({})

  // User count warning state
  const [userCountWarning, setUserCountWarning] = useState<string>("")





  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isValid },
    getValues,
  } = useForm<HybridSliceFormData & { coverageAreas: string[] }>({
    resolver: zodResolver(hybridSliceSchema),
    mode: "onChange", // Real-time validation için
    defaultValues: {
      name: "",
      sliceServiceType: undefined,
      sliceDifferentiator: "",
      slaProfileId: undefined,
      isAdvancedMode: false,
      status: undefined, // Status is optional, let backend decide
      applicationType: "",
      bandwidthMhz: undefined,
      gbrKbps: undefined,
      mbrKbps: undefined,
      latencyRequirementMs: undefined,
      reliability: undefined,
      packetLossRate: undefined,
      priority: "Level3",
      isolation: "Shared",
      trafficProfile: "eMBB",
      scheduler: "ProportionalFair",
      chargingPolicy: "UsageBased",
      userCount: 1000, // Match backend default
      coverageAreas: [],
    },
  })

  // Negative value warnings state
  const [negativeWarnings, setNegativeWarnings] = useState<{
    bandwidthMhz: boolean;
    gbrKbps: boolean;
    mbrKbps: boolean;
    latencyRequirementMs: boolean;
    reliability: boolean;
    packetLossRate: boolean;
  }>({
    bandwidthMhz: false,
    gbrKbps: false,
    mbrKbps: false,
    latencyRequirementMs: false,
    reliability: false,
    packetLossRate: false,
  })

  // Function to recalculate packet loss rate when reliability changes
  const recalculatePacketLossRate = async (reliability: number) => {
    try {
      const applicationType = "generic" // Default application type
      const sliceServiceType = watch("sliceServiceType") || 1
      
      const result = await networkSlicesApi.recalculatePacketLossRate(applicationType, sliceServiceType, reliability)
      
      // Update the packet loss rate in the form
      setValue("packetLossRate", result.packetLossRate)
      
      console.log('Recalculated packet loss rate:', result)
    } catch (error) {
      console.error('Error recalculating packet loss rate:', error)
    }
  }



  // Helper function to check negative values
  const checkNegativeValue = (fieldName: keyof typeof negativeWarnings, value: string) => {
    const numValue = parseFloat(value);
    const isNegative = !isNaN(numValue) && numValue < 0;
    
    setNegativeWarnings(prev => ({
      ...prev,
      [fieldName]: isNegative
    }));
    
    return isNegative;
  }

  // Custom validation functions
  const validateMbrGbr = (mbrValue: string, gbrValue: string) => {
    const mbr = parseFloat(mbrValue);
    const gbr = parseFloat(gbrValue);
    
    if (!isNaN(mbr) && !isNaN(gbr) && mbr < gbr) {
      setCustomErrors(prev => ({ ...prev, mbrKbps: "MBR must be greater than or equal to GBR" }));
      return false;
    } else {
      setCustomErrors(prev => ({ ...prev, mbrKbps: undefined }));
      return true;
    }
  }

  const validatePositiveValue = (fieldName: keyof typeof customErrors, value: string) => {
    const numValue = parseFloat(value);
    if (!isNaN(numValue) && numValue <= 0) {
      setCustomErrors(prev => ({ 
        ...prev, 
        [fieldName]: `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} must be greater than 0` 
      }));
      return false;
    } else {
      setCustomErrors(prev => ({ ...prev, [fieldName]: undefined }));
      return true;
    }
  }

  const validateReliabilityPacketLoss = (reliabilityValue: string, packetLossValue: string) => {
    // DISABLED - Validation commented out
    /*
    const reliability = parseFloat(reliabilityValue);
    const packetLoss = parseFloat(packetLossValue);
    
    if (!isNaN(reliability) && !isNaN(packetLoss)) {
      const expectedPacketLoss = 100 - reliability;
      const toleranceLimit = expectedPacketLoss * 1.5;
      const maxAllowedCombined = 100 + toleranceLimit;
      
      if ((reliability + packetLoss) > maxAllowedCombined) {
        setCustomErrors(prev => ({ 
          ...prev, 
          packetLossRate: `Reliability and Packet Loss Rate combined cannot exceed ${maxAllowedCombined.toFixed(1)}% (100% + 50% tolerance)` 
        }));
        return false;
      } else {
        setCustomErrors(prev => ({ ...prev, packetLossRate: undefined }));
        return true;
      }
    }
    */
    return true;
  }

  // GBR/MBR limit validation function - Disabled
  const validateGbrMbrLimits = async (gbrValue?: number, mbrValue?: number) => {
    // Validation disabled - no API calls
    setGbrMbrLimits(null);
  }



  const fetchCities = async () => {
    try {
      const cities = await networkSlicesApi.getTurkishCities()
      setTurkishCities(cities)
    } catch (error) {
      console.error('Error fetching cities:', error)
      // Fallback: Static list if API fails
      setTurkishCities([
        "Adana", "Adıyaman", "Afyonkarahisar", "Ağrı", "Amasya", "Ankara", "Antalya", "Artvin", "Aydın", "Balıkesir",
        "Bilecik", "Bingöl", "Bitlis", "Bolu", "Burdur", "Bursa", "Çanakkale", "Çankırı", "Çorum", "Denizli",
        "Diyarbakır", "Düzce", "Edirne", "Elazığ", "Erzincan", "Erzurum", "Eskişehir", "Gaziantep", "Giresun", "Gümüşhane",
        "Hakkâri", "Hatay", "Iğdır", "Isparta", "İstanbul", "İzmir", "Kahramanmaraş", "Karabük", "Karaman", "Kars",
        "Kastamonu", "Kayseri", "Kırıkkale", "Kırklareli", "Kırşehir", "Kilis", "Kocaeli", "Konya", "Kütahya", "Malatya",
        "Manisa", "Mardin", "Mersin", "Muğla", "Muş", "Nevşehir", "Niğde", "Ordu", "Osmaniye", "Rize",
        "Sakarya", "Samsun", "Siirt", "Sinop", "Sivas", "Şanlıurfa", "Şırnak", "Tekirdağ", "Tokat", "Trabzon",
        "Tunceli", "Uşak", "Van", "Yalova", "Yozgat", "Zonguldak"
      ])
    }
  }

  const handleCityChange = (city: string, checked: boolean) => {
    console.log('🏙️ handleCityChange called with:', { city, checked, currentSelectedCities: selectedCities })
    const newSelection = checked
      ? [...selectedCities, city]
      : selectedCities.filter((c) => c !== city)
    console.log('🏙️ New selection will be:', newSelection)
    setSelectedCities(newSelection)
    setValue("coverageAreas", newSelection)
    console.log('🏙️ State updated, new selectedCities should be:', newSelection)
  }

  const fetchAutoDefaults = async (sliceName: string, sliceServiceType?: number, userCount?: number) => {
    if (!sliceName.trim()) {
      setAutoDefaults(null)
      setShowAutoDefaults(false)
      return
    }

    try {
      setAutoDefaultsLoading(true)
      const result = await networkSlicesApi.getAutoDefaults(sliceName, sliceServiceType, userCount, selectedSlaProfileId || undefined)
      console.log('🔍 Auto defaults response:', result)
      console.log('🔍 Auto defaults isolation:', result?.autoDefaults?.isolation)
      setAutoDefaults(result)
      setShowAutoDefaults(true)
    
      // If service type was auto-detected, update both the form value and the local UI state
      const detectedServiceType = result?.detectedSliceServiceType
      if (detectedServiceType) {
        console.log('🔄 Backend returned detectedSliceServiceType:', detectedServiceType)
        setValue("sliceServiceType", detectedServiceType)
        setFormServiceType(detectedServiceType)
        console.log('🔄 Updated form with detected service type:', detectedServiceType)
      }

      // Auto-update form GBR/MBR values when auto defaults are fetched
      if (result && result.autoDefaults) {
        console.log('🔄 Auto-updating form GBR/MBR values:', { 
          gbrKbps: result.autoDefaults.gbrKbps, 
          mbrKbps: result.autoDefaults.mbrKbps 
        });
        
        // Update form values with new GBR/MBR
        setValue("gbrKbps", result.autoDefaults.gbrKbps);
        setValue("mbrKbps", result.autoDefaults.mbrKbps);
        setValue("bandwidthMhz", result.autoDefaults.bandwidthMhz);
        setValue("latencyRequirementMs", result.autoDefaults.latencyRequirementMs);
        setValue("reliability", result.autoDefaults.reliability);
        setValue("packetLossRate", result.autoDefaults.packetLossRate);
        setValue("priority", result.autoDefaults.priority as any);
        setValue("isolation", result.autoDefaults.isolation as any);
        setValue("scheduler", result.autoDefaults.scheduler as any);
      }
    } catch (error) {
      console.error('Error fetching auto defaults:', error)
      setAutoDefaults(null)
      setShowAutoDefaults(false)
    } finally {
      setAutoDefaultsLoading(false)
    }
  }

  const applyAutoDefaults = async () => {
    if (!autoDefaults) return

    const defaults = autoDefaults.autoDefaults
    
    // Enable advanced mode to show the applied values
    setValue("isAdvancedMode", true)
    
    // Always apply bandwidth and QoS parameters
    setValue("gbrKbps", defaults.gbrKbps)
    setValue("mbrKbps", defaults.mbrKbps)
    setValue("bandwidthMhz", defaults.bandwidthMhz)
    setValue("priority", defaults.priority as any)
    setValue("isolation", defaults.isolation as any)
    setValue("scheduler", defaults.scheduler as any)
    // Use detected service type from auto-detection results
    const detectedServiceType = autoDefaults?.detectedSliceServiceType
    if (detectedServiceType) {
      console.log('🔄 Apply Auto Defaults - detected service type:', detectedServiceType)
      // Simulate the same process as manual selection
      setValue("sliceServiceType", detectedServiceType)
      setFormServiceType(detectedServiceType) // keep UI in sync
      
      // Trigger the same logic as manual selection
      const sliceName = watch("name") || ""
      if (sliceName) {
        // Use the current estimated user count from autoDefaults to preserve recalculated values
        const currentUserCount = autoDefaults?.estimatedUserCount
        fetchAutoDefaults(sliceName, detectedServiceType, currentUserCount)
        
        // Auto-generate slice differentiator
        const generatedSD = await generateSliceDifferentiator(sliceName, detectedServiceType)
        setValue("sliceDifferentiator", generatedSD)

        // Check name existence with new service type
        checkNameExists(sliceName, detectedServiceType)
      }
    }
    
    // Map scheduler to traffic profile based on service type
    const serviceType = watch("sliceServiceType") || 1
    let trafficProfile: string
    switch (serviceType) {
      case 1: // eMBB
        trafficProfile = "eMBB"
        break
      case 2: // URLLC
        trafficProfile = "URLLC"
        break
      case 3: // mMTC
        trafficProfile = "mMTC"
        break
      default:
        trafficProfile = "eMBB"
    }
    setValue("trafficProfile", trafficProfile as any)

    // Apply detected application type so it appears in Advanced Slice Parameters
    const detectedAppType = autoDefaults?.detectedApplicationType
    if (detectedAppType) {
      console.log('🔄 Apply Auto Defaults - detected application type:', detectedAppType)
      setValue("applicationType", detectedAppType)
      try {
        // Keep NF instances panel in sync with detected types
        await loadNfInstances(trafficProfile, detectedAppType)
      } catch (e) {
        console.error('❌ Error loading NF instances for detected types:', e)
      }
    }

    // Apply latency - use SLA objective value if available, otherwise use auto-detection
    const latencyObjective = slaObjectives.find(obj => obj.metricName.toLowerCase().includes('latency'))
    if (latencyObjective) {
      setValue("latencyRequirementMs", latencyObjective.targetValue)
    } else {
      setValue("latencyRequirementMs", defaults.latencyRequirementMs)
    }

    // Apply reliability - use SLA objective value if available, otherwise use auto-detection
    const reliabilityObjective = slaObjectives.find(obj => obj.metricName.toLowerCase().includes('reliability'))
    if (reliabilityObjective) {
      setValue("reliability", reliabilityObjective.targetValue)
    } else {
      setValue("reliability", defaults.reliability)
    }

    // Apply packet loss rate - use SLA objective value if available, otherwise use auto-detection
    const packetLossObjective = slaObjectives.find(obj => 
      obj.metricName.toLowerCase().includes('packet') || 
      obj.metricName.toLowerCase().includes('loss')
    )
    if (packetLossObjective) {
      setValue("packetLossRate", packetLossObjective.targetValue)
    } else {
      setValue("packetLossRate", defaults.packetLossRate)
    }

    // Apply the user count to the form
    setValue("userCount", autoDefaults.estimatedUserCount)

    const appliedValues = []
    appliedValues.push(`GBR: ${defaults.gbrKbps.toLocaleString()} Kbps`)
    appliedValues.push(`MBR: ${defaults.mbrKbps.toLocaleString()} Kbps`)
    
    if (latencyObjective) {
      appliedValues.push(`Latency: ${latencyObjective.targetValue} ms (from SLA)`)
    } else {
      appliedValues.push(`Latency: ${defaults.latencyRequirementMs} ms`)
    }
    
    if (reliabilityObjective) {
      appliedValues.push(`Reliability: ${reliabilityObjective.targetValue}% (from SLA)`)
    } else {
      appliedValues.push(`Reliability: ${defaults.reliability}%`)
    }

    if (packetLossObjective) {
      appliedValues.push(`Packet Loss Rate: ${packetLossObjective.targetValue}% (from SLA)`)
    } else {
      appliedValues.push(`Packet Loss Rate: ${defaults.packetLossRate}%`)
    }

    toast({
      title: "Auto-defaults applied successfully! 🎯",
      description: `Advanced mode activated with ${autoDefaults.estimatedUserCount.toLocaleString()} users. Applied: ${appliedValues.join(', ')}`,
    })
  }



  const isAdvancedMode = watch("isAdvancedMode")
  const selectedSlaProfileId = watch("slaProfileId")
  const selectedApplicationType = watch("applicationType")
  
  // Simple validation - only check name and service type for draft
  const sliceName = watch("name")
  const sliceServiceType = watch("sliceServiceType")
  
  // Use manual state for validation
  const isRequiredFieldsValid = Boolean(formName && formName.trim() !== "" && formServiceType && formServiceType > 0)
  
  // Additional validation for active slice creation
  const isActiveSliceValid = isRequiredFieldsValid && 
    selectedCities.length > 0 && 
    selectedSlaProfileId && 
    selectedSlaProfileId.trim() !== ""

  // Check if form is valid for draft creation (only name and service type required)
  const canCreateDraft = isRequiredFieldsValid && !isNameTaken
  
  // Check if form is valid for active slice creation (requires more validation)
  const canCreateActive = isActiveSliceValid && !isNameTaken
  
  // Generate Slice Differentiator automatically using API with uniqueness checking
  const generateSliceDifferentiator = async (sliceName: string, sliceServiceType: number): Promise<string> => {
    if (!sliceName || !sliceServiceType) return ""
    
    try {
      console.log('🔄 Generating unique slice differentiator for:', { sliceName, sliceServiceType })
      const result = await networkSlicesApi.generateSliceDifferentiator(sliceName, sliceServiceType)
      console.log('✅ Generated unique SD:', result.sliceDifferentiator)
      return result.sliceDifferentiator
    } catch (error) {
      console.error("❌ Error generating slice differentiator:", error)
      toast({
        title: "Warning",
        description: "Could not generate unique slice differentiator. Using fallback generation.",
        variant: "destructive",
      })
      
      // Fallback to local generation if API fails
      const input = `${sliceName.toLowerCase()}_${sliceServiceType}`
      let hash = 0
      
      for (let i = 0; i < input.length; i++) {
        const char = input.charCodeAt(i)
        hash = ((hash << 5) - hash) + char
        hash = hash & hash // Convert to 32-bit integer
      }
      
      // Convert to 6-character hex string
      const hexString = Math.abs(hash).toString(16).toUpperCase()
      const fallbackSD = hexString.padStart(6, '0').substring(0, 6)
      console.log('🔄 Using fallback SD:', fallbackSD)
      return fallbackSD
    }
  }

  // Check if slice name already exists (case-insensitive)
  const checkNameExists = async (name: string, serviceType: number) => {
    if (!name.trim() || !serviceType) {
      return
    }

    // Clear previous debounce
    if (nameCheckDebounce) {
      clearTimeout(nameCheckDebounce)
    }

    // Set new debounce
    const timeout = setTimeout(async () => {
      try {
        console.log('🔍 Checking name existence for:', { name, serviceType })
        const exists = await networkSlicesApi.checkNameExists(name, serviceType)
        console.log('📡 Name existence result:', exists)
        
        if (exists) {
          setIsNameTaken(true)
          toast({
            title: "Name Already Exists",
            description: `A slice with this name already exists for service type ${serviceType} (case-insensitive). Please choose a different name.`,
            variant: "destructive",
          })
          return // Exit early if name is taken
        }
        
        // If we get here, this service type is available
        // Only set isNameTaken to false if we've checked all service types and none are taken
        if (serviceType === 3) { // Last service type checked
          setIsNameTaken(false)
        }
      } catch (error) {
        console.error('❌ Error checking name existence:', error)
        // Don't show error toast for validation checks, just log
      }
    }, 500) // 500ms debounce

    setNameCheckDebounce(timeout)
  }

  // Load initial data
  useEffect(() => {
    loadSlaProfiles()
    loadApplicationTypes()
    fetchCities()
  }, [])

  // Load NF instances when autoDefaults changes
  useEffect(() => {
    console.log('🔍 useEffect triggered - autoDefaults changed:', autoDefaults)
    console.log('🔍 autoDefaults type:', typeof autoDefaults)
    console.log('🔍 autoDefaults keys:', autoDefaults ? Object.keys(autoDefaults) : 'null')
    
    // Check both direct and nested structure
    const detectedApplicationType = autoDefaults?.detectedApplicationType || autoDefaults?.autoDefaults?.detectedApplicationType
    const detectedSliceType = autoDefaults?.detectedSliceType || autoDefaults?.autoDefaults?.detectedSliceType
    
    console.log('🔍 Extracted values:', { detectedApplicationType, detectedSliceType })
    
    if (detectedApplicationType && detectedSliceType) {
      console.log('🔍 ✅ Conditions met - calling loadNfInstances')
      console.log('🔍 Calling loadNfInstances with:', {
        sliceType: detectedSliceType,
        applicationType: detectedApplicationType
      })
      loadNfInstances(detectedSliceType, detectedApplicationType)
    } else {
      console.log('🔍 ❌ Conditions not met - missing required fields')
      console.log('🔍 autoDefaults missing required fields:', {
        detectedApplicationType,
        detectedSliceType,
        hasDetectedApplicationType: !!detectedApplicationType,
        hasDetectedSliceType: !!detectedSliceType
      })
    }
    
    // Auto-fill form fields with detected values
    if (detectedApplicationType && detectedApplicationType.trim() !== "") {
      console.log('🔍 Auto-filling applicationType field:', detectedApplicationType)
      console.log('🔍 Before setValue - current form value:', getValues("applicationType"))
      setValue("applicationType", detectedApplicationType, { 
        shouldValidate: true, 
        shouldDirty: true, 
        shouldTouch: true 
      })
      console.log('🔍 After setValue - new form value:', getValues("applicationType"))
      setAutoFilledApplicationType(detectedApplicationType)
    }
    
    if (detectedSliceType && detectedSliceType.trim() !== "") {
      console.log('🔍 Auto-filling sliceServiceType field:', detectedSliceType)
      // Convert slice type string to number
      const sliceTypeMap: { [key: string]: number } = {
        'eMBB': 1,
        'URLLC': 2,
        'mMTC': 3
      }
      const sliceServiceType = sliceTypeMap[detectedSliceType]
      if (sliceServiceType) {
        console.log('🔍 Before setValue - current form value:', getValues("sliceServiceType"))
        setValue("sliceServiceType", sliceServiceType, { 
          shouldValidate: true, 
          shouldDirty: true, 
          shouldTouch: true 
        })
        console.log('🔍 After setValue - new form value:', getValues("sliceServiceType"))
        setAutoFilledSliceServiceType(sliceServiceType)
      }
    }
  }, [autoDefaults, setValue])

  // Validate GBR/MBR limits when autoDefaults, sliceServiceType, or GBR/MBR values change
  useEffect(() => {
    const gbrValue = watch("gbrKbps");
    const mbrValue = watch("mbrKbps");
    
    if (autoDefaults?.detectedApplicationType || autoDefaults?.autoDefaults?.detectedApplicationType) {
      validateGbrMbrLimits(gbrValue || undefined, mbrValue || undefined);
    }
  }, [autoDefaults, watch("sliceServiceType"), watch("gbrKbps"), watch("mbrKbps")])

  // Re-fetch auto defaults when sliceServiceType changes
  useEffect(() => {
    const sliceName = watch("name");
    const sliceServiceType = watch("sliceServiceType");
    
    if (sliceName && sliceServiceType) {
      const userCount = autoDefaults?.estimatedUserCount || 1000;
      console.log('🔄 Slice Service Type changed, re-fetching auto defaults:', { sliceName, sliceServiceType, userCount });
      fetchAutoDefaults(sliceName, sliceServiceType, userCount);
    }
  }, [watch("sliceServiceType")])

  // Re-fetch auto defaults when estimatedUserCount changes
  useEffect(() => {
    const sliceName = watch("name");
    const sliceServiceType = watch("sliceServiceType");
    const userCount = autoDefaults?.estimatedUserCount;
    
    if (sliceName && sliceServiceType && userCount && userCount > 0) {
      console.log('🔄 User Count changed, re-fetching auto defaults:', { sliceName, sliceServiceType, userCount });
      fetchAutoDefaults(sliceName, sliceServiceType, userCount);
    }
  }, [autoDefaults?.estimatedUserCount])

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (nameCheckDebounce) {
        clearTimeout(nameCheckDebounce)
      }
    }
  }, [nameCheckDebounce])

  // Check name existence when slice name changes
  useEffect(() => {
    const sliceName = watch("name");
    if (sliceName && sliceName.trim()) {
      // Check name existence against all service types
      checkNameExists(sliceName, 1); // Check against eMBB
      checkNameExists(sliceName, 2); // Check against URLLC
      checkNameExists(sliceName, 3); // Check against mMTC
    } else {
      setIsNameTaken(false);
    }
  }, [watch("name")])

  // Load SLA objectives when SLA profile is selected
  useEffect(() => {
    if (selectedSlaProfileId) {
      loadSlaObjectives(selectedSlaProfileId)
      
      // Re-fetch auto defaults with the selected SLA profile
      const sliceName = watch("name")
      const sliceServiceType = watch("sliceServiceType")
      const userCount = autoDefaults?.estimatedUserCount || 1000
      if (sliceName && sliceServiceType) {
        fetchAutoDefaults(sliceName, sliceServiceType, userCount)
      }
    }
  }, [selectedSlaProfileId])

  // Application type selection is handled by the form

  // Click outside handler for dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false)
      }
    }

    if (dropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [dropdownOpen])

  const loadSlaProfiles = async () => {
    try {
      const profiles = await networkSlicesApi.getSlaProfiles()
      setSlaProfiles(profiles)
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load SLA profiles",
        variant: "destructive",
      })
    }
  }

  const loadSlaObjectives = async (slaProfileId: string) => {
    try {
      const objectives = await networkSlicesApi.getSlaObjectives(slaProfileId)
      setSlaObjectives(objectives)
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load SLA objectives",
        variant: "destructive",
      })
    }
  }

  const loadApplicationTypes = async () => {
    try {
      // Load application types from the backend
      const response = await fetch('/api/slices/application-types')
      const types = await response.json()
      setApplicationTypes(types)
    } catch (error) {
      // Fallback to hardcoded application types
      setApplicationTypes([
        'hd_video', 'cloud_gaming', 'factory_automation', 'smart_metering',
        'vr', 'remote_surgery', 'surveillance_camera', 'autonomous_car',
        'autonomous_vehicle', 'voice_over_nr', 'smart_city', 'emergency_services',
        'remote_education', 'agriculture_monitoring', 'smart_home', 'logistics_tracking',
        'massive_connectivity', 'mission_critical', 'generic'
      ])
    }
  }

  const loadNfInstances = async (sliceType: string, applicationType: string) => {
    try {
      setNfInstancesLoading(true)
      console.log('🔍 Loading NF instances for:', { sliceType, applicationType })
      const response = await networkSlicesApi.getNfInstances(sliceType, applicationType)
      console.log('🔍 NF instances response:', response)
      setNfInstances(response)
    } catch (error) {
      console.error('Error loading NF instances:', error)
      setNfInstances(null)
    } finally {
      setNfInstancesLoading(false)
    }
  }

  const handleGenerateRequirements = async () => {
    console.log('🔍 handleGenerateRequirements called')
    console.log('🔍 userPrompt:', userPrompt)
    
    if (!userPrompt.trim()) {
      console.log('❌ userPrompt is empty, showing validation error')
      toast({
        title: "Validation Error",
        description: "Please enter your slice requirements or purpose",
        variant: "destructive",
      })
      return
    }

    try {
      console.log('🚀 Starting requirements generation...')
      setIsGeneratingRequirements(true)
      setIsProfileMatchingInProgress(true)
      setShowProfileMatching(false)
      setProfileMatchingResults(null)
      
      // Get current form values
      const formValues = getValues()
      const currentSliceName = formValues.name || ""
      
      // Get detected application type from autoDefaults
      const detectedApplicationType = autoDefaults?.detectedApplicationType || ""
      
      // Get detected slice type from autoDefaults
      const detectedSliceType = autoDefaults?.detectedSliceType || ""
      
      console.log('🔍 Form values:', {
        sliceName: currentSliceName,
        detectedApplicationType: detectedApplicationType,
        detectedSliceType: detectedSliceType,
        userPrompt: userPrompt,
        autoDefaults: autoDefaults
      })
      
      if (!currentSliceName.trim()) {
        console.log('❌ sliceName is empty, showing validation error')
        toast({
          title: "Validation Error",
          description: "Please enter a slice name before generating requirements",
          variant: "destructive",
        })
        return
      }

      // Convert autoDefaults to simplified format with only required fields for Python API
      const convertAutoDefaultsToDto = (autoDefaults: any): SimplifiedAutoDetectionResultsDto | undefined => {
        if (!autoDefaults) return undefined;
        
        return {
          predictedUserCount: autoDefaults.estimatedUserCount || 0,
          isolation: autoDefaults.autoDefaults?.isolation || "",
          scheduler: autoDefaults.autoDefaults?.scheduler || "",
          // isAutoDetected is NOT sent to Python API - only used for UI display
        };
      };

      // Prepare simplified request payload with only required fields
      const request: GenerateRequirementsRequestDto = {
        sliceName: currentSliceName,
        detectedApplicationType: detectedApplicationType,
        detectedSliceType: detectedSliceType,
        userPrompt: userPrompt,
        autoDetectionResults: convertAutoDefaultsToDto(autoDefaults)
      }

      console.log('🤖 Simplified request:', request)
      console.log('🤖 Request JSON:', JSON.stringify(request, null, 2))
      console.log('🔍 DEBUG: userPrompt value:', userPrompt)
      console.log('🔍 DEBUG: userPrompt type:', typeof userPrompt)
      console.log('🔍 DEBUG: userPrompt length:', userPrompt.length)
      console.log('🔍 DEBUG: userPrompt trimmed:', userPrompt.trim())
      
      // Call the API
      const response = await networkSlicesApi.generateRequirements(request, { 
        timeout: 900000  // 15 dakika = 900,000 ms (backend ile uyumlu)
      })
      
      console.log('📡 Generate requirements response:', response)
      console.log('🔍 DEBUG - Response keys:', Object.keys(response))
      console.log('🔍 DEBUG - profile_matching_performed:', response.profile_matching_performed)
      console.log('🔍 DEBUG - profile_matching_results:', response.profile_matching_results)
      
      if (response.selected_metrics && response.selected_metrics.length > 0) {
        // Store the generated requirements
        setGeneratedRequirements(response)
        console.log('✅ Generated requirements stored')
        
        // Check if profile matching was performed automatically
        if (response.profile_matching_performed && response.profile_matching_results) {
          console.log('🎯 Profile matching results found, setting state...')
          setProfileMatchingResults(response.profile_matching_results)
          setShowProfileMatching(true)
          setIsProfileMatchingInProgress(false)
          console.log('🎯 Profile matching state set - showProfileMatching:', true)
          
          toast({
            title: "Profile Matching Completed",
            description: `Found ${response.profile_matching_results.results.length} matching SLA profiles. Check the recommendations below.`,
            variant: "default",
          })
        } else {
          console.log('❌ No profile matching results found')
          console.log('❌ profile_matching_performed:', response.profile_matching_performed)
          console.log('❌ profile_matching_results:', response.profile_matching_results)
          setIsProfileMatchingInProgress(false)
        }
        
        // Apply the generated configuration to the form
        if (response.generatedConfig?.qosParameters) {
          const qos = response.generatedConfig.qosParameters
          setValue("bandwidthMhz", qos.bandwidthMhz)
          setValue("gbrKbps", qos.gbrKbps)
          setValue("mbrKbps", qos.mbrKbps)
          setValue("latencyRequirementMs", qos.latencyRequirementMs)
          setValue("reliability", qos.reliability)
          setValue("packetLossRate", qos.packetLossRate)
          setValue("priority", qos.priority as any)
        }
        
        if (response.generatedConfig?.recommendedSliceServiceType) {
          setValue("sliceServiceType", response.generatedConfig.recommendedSliceServiceType)
        }
        
        if (response.generatedConfig?.recommendedUserCount) {
          setValue("userCount", response.generatedConfig.recommendedUserCount)
        }
        
        if (response.generatedConfig?.recommendedIsolationLevel) {
          setValue("isolation", response.generatedConfig.recommendedIsolationLevel as any)
        }
        
        if (response.generatedConfig?.recommendedScheduler) {
          setValue("scheduler", response.generatedConfig.recommendedScheduler as any)
        }
        
        if (response.generatedConfig?.recommendedChargingPolicy) {
          setValue("chargingPolicy", response.generatedConfig.recommendedChargingPolicy as any)
        }
        
        // Check if operator selected an existing SLA profile
        const selectedSlaProfileId = watch("slaProfileId")
        
        if (!selectedSlaProfileId) {
          // Operator yeni profile seçmedi, onay için profile verilerini hazırla
          console.log('🔄 Preparing profile data for user confirmation...')
          
          // Generate profile name: sliceName_Profile
          const sliceName = watch("name") || "Slice"
          const profileName = `${sliceName}_Profile`
          
          // Determine adjustment frequency based on metric types
          const adjustmentFrequency = determineAdjustmentFrequency(response.selected_metrics)
          
          // Prepare profile data for confirmation
          const profileData = {
            name: profileName,
            category: 'Standard' as any,
            status: 'ACTIVE' as any,
            adjustmentFrequency: adjustmentFrequency,
            objectives: response.selected_metrics.map((metric: MetricResultDto) => ({
              metricName: metric.metric_name || metric.metric_type || 'Unknown Metric',
              targetValue: metric.target_value || 0,
              unit: metric.unit || 'N/A',
              measurementInterval: metric.measurement_interval || 'PT1M',
              metricType: mapMetricType(metric.metric_type) as any,
              status: 'ACTIVE' as any,
              direction: metric.direction || undefined,
              justification: metric.justification || undefined,
              sourceHint: metric.source_hint || undefined,
              confidence: metric.confidence || undefined
            }))
          }
          
          // Set pending profile data and show confirmation
          setPendingProfileData(profileData)
          setShowProfileConfirmation(true)
          
          toast({
            title: "Profile Creation Pending",
            description: `Review the generated metrics and confirm to create "${profileName}" profile.`,
          })
          
        } else {
          // Operator mevcut profile seçti, sadece bilgilendir
          toast({
            title: "Requirements Generated Successfully",
            description: `Generated ${response.selected_metrics.length} metrics. Using selected SLA profile.`,
          })
        }
        
        // Clear the prompt after successful generation
        setUserPrompt("")
      } else {
        console.log('❌ Generation failed:', response.error_message)
        console.log('❌ Full response:', response)
        toast({
          title: "Generation Failed",
          description: response.error_message || "No error message provided. Please check the console for details.",
          variant: "destructive",
        })
      }
      
    } catch (error: any) {
      console.error('💥 Error generating requirements:', error)
      console.error('💥 Error details:', {
        message: error?.message,
        status: error?.status,
        details: error?.details,
        stack: error?.stack
      })
      toast({
        title: "Error",
        description: error.response?.data?.error || error.message || "Failed to generate requirements. Please try again.",
        variant: "destructive",
      })
    } finally {
      console.log('🏁 Setting isGeneratingRequirements to false')
      setIsGeneratingRequirements(false)
      setIsProfileMatchingInProgress(false)
    }
  }

  const onSubmit = async (data: HybridSliceFormData & { coverageAreas: string[] }) => {
    console.log('🚀 onSubmit called with data:', data)
    console.log('🚀 Form validation errors:', errors)
    console.log('🚀 Form is valid:', isValid)
    console.log('🚀 All form errors:', JSON.stringify(errors, null, 2))
    
    try {
      setLoading(true)
      console.log('🚀 Starting submission process...')
      console.log('🔍 DEBUG: Step 1 - Starting submission process')

      // Validate GBR/MBR limits before submission
      console.log('🔍 DEBUG: Step 2 - Checking GBR/MBR limits')
      if (gbrMbrLimits && !gbrMbrLimits.isValid && gbrMbrLimits.errors.length > 0) {
        toast({
          title: "Validation Error",
          description: gbrMbrLimits.errors.join(", "),
          variant: "destructive",
        })
        setLoading(false)
        return
      }

      console.log('🔍 DEBUG: Step 3 - GBR/MBR validation passed')
      
      // Validate reliability before submission
      console.log('🔍 DEBUG: Step 4 - Checking reliability validation')
      if (data.reliability !== undefined && data.reliability !== null) {
        if (data.reliability < 0 || data.reliability >= 100) {
          toast({
            title: "Validation Error",
            description: "Reliability must be between 0 and less than 100",
            variant: "destructive",
          })
          setLoading(false)
          return
        }
      }

      console.log('🔍 DEBUG: Step 5 - Reliability validation passed')
      
      // Prepare hybrid slice data
      console.log('🔍 DEBUG: Step 6 - Preparing hybrid slice data')
      const hybridSliceData = {
        name: data.name,
        sliceServiceType: data.sliceServiceType,
        sliceDifferentiator: data.sliceDifferentiator,
        slaProfileId: data.slaProfileId && data.slaProfileId.trim() !== "" ? data.slaProfileId : null,
        status: data.status || undefined, // Only send if user selected a status
        isAdvancedMode: data.isAdvancedMode,
        
        // Rule-based NF instance selection
        applicationType: data.applicationType,
        
        // Always include advanced slice parameters (for both draft and active)
        bandwidthMhz: data.bandwidthMhz,
        gbrKbps: data.gbrKbps,
        mbrKbps: data.mbrKbps,
        latencyRequirementMs: data.latencyRequirementMs,
        reliability: data.reliability,
        packetLossRate: data.packetLossRate,
        priority: data.priority,
        isolation: data.isolation,
        trafficProfile: data.trafficProfile,
        scheduler: data.scheduler,
        chargingPolicy: data.chargingPolicy,
        userCount: data.userCount || autoDefaults?.estimatedUserCount || 1000, // Use auto-detected value if not set
        coverageAreas: selectedCities,
      }

      console.log('🔍 DEBUG: Step 7 - Hybrid slice data prepared')
      
      // Validate application type selection for advanced mode
      console.log('🔍 DEBUG: Step 8 - Checking application type validation')
      console.log('🔍 DEBUG: data.isAdvancedMode:', data.isAdvancedMode)
      console.log('🔍 DEBUG: data.applicationType:', data.applicationType)
      console.log('🔍 DEBUG: autoDefaults.detectedApplicationType:', autoDefaults?.detectedApplicationType)
      console.log('🔍 DEBUG: Form values before validation:', getValues())
      console.log('🔍 DEBUG: Current form state:', { isValid, errors })
      
      // Auto-fill application type if not set but available from auto-detection
      if (data.isAdvancedMode && (!data.applicationType || data.applicationType.trim() === "")) {
        if (autoDefaults?.detectedApplicationType && autoDefaults.detectedApplicationType.trim() !== "") {
          console.log('🔍 DEBUG: Auto-filling application type from autoDefaults:', autoDefaults.detectedApplicationType)
          data.applicationType = autoDefaults.detectedApplicationType
        } else {
          console.log('🔍 DEBUG: Application type validation FAILED - showing error toast')
          toast({
            title: "Validation Error",
            description: "Application type is required for rule-based NF instance selection in advanced mode",
            variant: "destructive",
          })
          setLoading(false)
          return
        }
      }

      console.log('🔍 DEBUG: Step 9 - Application type validation passed')
      
      console.log('🔍 DEBUG: Form data from react-hook-form:', data)
      console.log('🔍 DEBUG: autoDefaults state:', autoDefaults)
      console.log('🔍 DEBUG: data.userCount value:', data.userCount)
      console.log('🔍 DEBUG: autoDefaults.estimatedUserCount:', autoDefaults?.estimatedUserCount)
      console.log('🔍 DEBUG: Final userCount to be sent:', data.userCount || autoDefaults?.estimatedUserCount || 1000)
      
      console.log('Submitting hybrid slice data:', hybridSliceData) // Debug log
      console.log('Submitting hybrid slice data (JSON):', JSON.stringify(hybridSliceData, null, 2)) // Detailed JSON log
      
      console.log('🔍 DEBUG: Step 10 - About to make API call')
      console.log('🚀 Making API call to backend...')
      console.log('🔍 DEBUG: networkSlicesApi.create called with:', hybridSliceData)
      
      try {
        const result = await networkSlicesApi.create(hybridSliceData)
        console.log('✅ Hybrid slice creation result:', result) // Debug log
      } catch (apiError) {
        console.error('🔍 DEBUG: networkSlicesApi.create error:', apiError)
        throw apiError
      }

      const statusMessage = data.status === "Active" 
        ? "created and activated" 
        : "saved as draft"
      
      toast({
        title: "Başarılı",
        description: `Hybrid network slice ${statusMessage}`,
      })

      onSuccess()
    } catch (error: any) {
      console.error('🔍 DEBUG: Error creating slice:', error)
      console.error('🔍 DEBUG: Error type:', typeof error)
      console.error('🔍 DEBUG: Error name:', error?.name || 'Unknown')
      console.error('🔍 DEBUG: Error message:', error?.message || 'No message')
      console.error('🔍 DEBUG: Error stack:', error?.stack || 'No stack')
      
      if (error?.name === 'ApiException') {
        console.error('🔍 DEBUG: API Exception status:', error?.status || 'Unknown')
        console.error('🔍 DEBUG: API Exception details:', error?.details || 'No details')
      }
      
      toast({
        title: "Error",
        description: "Failed to create hybrid network slice",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDraftConfirm = async () => {
    setShowDraftConfirm(false)
    const formData = getValues()
    
    // For draft submission, we only need name and service type
    // Bypass form validation and submit directly
    try {
      setLoading(true)
      console.log('🚀 Starting draft submission process...')

      // Validate GBR/MBR limits before submission
      if (gbrMbrLimits && !gbrMbrLimits.isValid && gbrMbrLimits.errors.length > 0) {
        toast({
          title: "Validation Error",
          description: gbrMbrLimits.errors.join(", "),
          variant: "destructive",
        })
        setLoading(false)
        return
      }

      // Prepare draft slice data with minimal requirements
      const draftSliceData = {
        name: formData.name,
        sliceServiceType: formData.sliceServiceType || undefined,
        sliceDifferentiator: formData.sliceDifferentiator || "",
        slaProfileId: formData.slaProfileId || null,
        status: "Draft" as const,
        isAdvancedMode: formData.isAdvancedMode || false,
        


        // Advanced slice parameters (optional for draft)
        bandwidthMhz: formData.bandwidthMhz || undefined,
        gbrKbps: formData.gbrKbps || undefined,
        mbrKbps: formData.mbrKbps || undefined,
        latencyRequirementMs: formData.latencyRequirementMs || undefined,
        reliability: formData.reliability || undefined,
        packetLossRate: formData.packetLossRate || undefined,
        priority: formData.priority || "Level3",
        isolation: formData.isolation || "Shared",
        trafficProfile: formData.trafficProfile || "eMBB",
        scheduler: formData.scheduler || "ProportionalFair",
        chargingPolicy: formData.chargingPolicy || "UsageBased",
        userCount: formData.userCount || 1000,
        coverageAreas: selectedCities,
      }

      // For Draft: Include application type for rule-based NF instance selection
      if (formData.isAdvancedMode && formData.applicationType) {
        Object.assign(draftSliceData, {
          applicationType: formData.applicationType,
        })
      }

            console.log('Submitting draft slice data:', draftSliceData)
      console.log('Submitting draft slice data (JSON):', JSON.stringify(draftSliceData, null, 2))
      console.log('🚀 Making API call to backend...')
      const result = await networkSlicesApi.create(draftSliceData, { timeout: 60000 })
      
      console.log('✅ Draft slice creation result:', result)

      toast({
        title: "Başarılı",
        description: "Hybrid network slice saved as draft",
      })

      onSuccess()
    } catch (error) {
      console.error('Error creating draft slice:', error)
      toast({
        title: "Error",
        description: "Failed to create draft hybrid network slice",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleActiveConfirm = async () => {
    setShowActiveConfirm(false)
    const formData = getValues()
    
    // For active submission, we need full validation
    // Use the regular onSubmit function which has proper validation
    await onSubmit({...formData, status: "Active"})
  }

  // Profile creation confirmation handler
  const handleCreateProfile = async () => {
    if (!pendingProfileData) return
    
    try {
      setIsCreatingProfile(true)
      console.log('🔄 Creating confirmed SLA profile...')
      
      // Create new SLA profile
      const newProfile = await slaProfilesApi.create({
        name: pendingProfileData.name,
        category: pendingProfileData.category,
        status: pendingProfileData.status,
        adjustmentFrequency: pendingProfileData.adjustmentFrequency,
        objectives: [] // Empty initially, will add objectives separately
      })
      
      console.log('✅ Created confirmed SLA profile:', newProfile)
      
      // Set the new profile as selected
      setValue("slaProfileId", newProfile.id)
      
      // Add generated metrics as objectives to the new profile
      const objectives = await Promise.all(
        pendingProfileData.objectives.map(async (objective: any) => {
          try {
            const createdObjective = await slaObjectivesApi.create(newProfile.id, objective)
            console.log('✅ Created objective:', createdObjective)
            return createdObjective
          } catch (error) {
            console.error('❌ Error creating objective:', error)
            return null
          }
        })
      )
      
      // Filter out failed objectives
      const successfulObjectives = objectives.filter(obj => obj !== null)
      console.log(`✅ Successfully created ${successfulObjectives.length}/${pendingProfileData.objectives.length} objectives`)
      
      // Reload SLA profiles to include the new one
      await loadSlaProfiles()
      
      // Reload SLA objectives for the new profile
      await loadSlaObjectives(newProfile.id)
      
      // Close confirmation dialog and clear pending data
      setShowProfileConfirmation(false)
      setPendingProfileData(null)
      
      toast({
        title: "SLA Profile Created Successfully",
        description: `Created "${pendingProfileData.name}" with ${successfulObjectives.length} objectives from generated metrics.`,
      })
      
    } catch (error) {
      console.error('❌ Error creating confirmed SLA profile:', error)
      toast({
        title: "Error",
        description: "Failed to create SLA profile. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsCreatingProfile(false)
    }
  }

  // Cancel profile creation
  const handleCancelProfile = () => {
    setShowProfileConfirmation(false)
    setPendingProfileData(null)
    toast({
      title: "Profile Creation Cancelled",
      description: "You can still create a profile manually or select an existing one.",
    })
  }

  return (
    <>
      <div className="min-h-screen bg-gradient-to-br from-neutral-50 via-white to-neutral-100 p-6">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex items-center space-x-4 mb-8">
            <Button variant="ghost" onClick={onCancel}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Create New Network Slice</h1>
              <p className="text-muted-foreground">
                Enter required information for hybrid network slice configuration
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
            {/* Hidden fields for form state */}
            <input type="hidden" {...register("userCount")} />
            
            {/* Simple Mode Section */}
            <Card className="border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
              <CardHeader className="bg-gradient-to-r from-blue-600 to-blue-800 text-white rounded-t-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                    <Zap className="w-5 h-5" />
                  </div>
                  <div>
                    <CardTitle className="text-xl">Basic Information</CardTitle>
                    <CardDescription className="text-blue-100">Required fields for all slices</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-yellow-400 rounded-full mr-2"></span>
                      Slice Name *
                    </Label>
                    <Input
                      id="name"
                      value={formName}
                      placeholder="Enter slice name"
                      className={`h-12 border-2 transition-all duration-200 ${
                        isNameTaken 
                          ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-200' 
                          : 'border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200'
                      }`}
                      onChange={async (e) => {
                        const sliceName = e.target.value
                        setValue("name", sliceName) // Manually set form value
                        setFormName(sliceName) // Update manual state
                        
                        // Reset slice service type when slice name changes
                        setFormServiceType(undefined)
                        setValue("sliceServiceType", undefined as any) // Reset to undefined
                        
                        if (sliceName.trim()) {
                          // Auto-detect service type when slice name changes
                          fetchAutoDefaults(sliceName)
                          
                          // Auto-generate slice differentiator
                          const currentSliceServiceType = Number(watch("sliceServiceType") ?? 0)
                          if (currentSliceServiceType > 0) {
                            const generatedSD = await generateSliceDifferentiator(sliceName, currentSliceServiceType)
                            setValue("sliceDifferentiator", generatedSD)
                          }

                          // Check name existence - check against all service types since we don't have one selected yet
                          checkNameExists(sliceName, 1) // Check against eMBB first
                          checkNameExists(sliceName, 2) // Check against URLLC
                          checkNameExists(sliceName, 3) // Check against mMTC
                        } else {
                          setAutoDefaults(null)
                          setShowAutoDefaults(false)
                          setValue("sliceDifferentiator", "")
                          setIsNameTaken(false)
                        }
                      }}
                      onBlur={async (e) => {
                        const sliceName = e.target.value
                        if (sliceName.trim()) {
                          // Check name existence against all service types on blur
                          checkNameExists(sliceName, 1) // Check against eMBB
                          checkNameExists(sliceName, 2) // Check against URLLC
                          checkNameExists(sliceName, 3) // Check against mMTC
                        }
                      }}
                    />

                    {isNameTaken && (
                      <p className="text-sm text-red-500 mt-1 flex items-center">
                        <span className="w-1 h-1 bg-red-500 rounded-full mr-2"></span>
                        A slice with this name already exists for the selected service type (case-insensitive).
                      </p>
                    )}
                    {errors.name && (
                      <p className="text-sm text-red-500 mt-1 flex items-center">
                        <span className="w-1 h-1 bg-red-500 rounded-full mr-2"></span>
                        {errors.name.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sliceServiceType" className="text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-yellow-400 rounded-full mr-2"></span>
                      Slice Service Type *
                    </Label>
                    <Select 
                      value={formServiceType !== undefined ? formServiceType.toString() : ""}
                      onValueChange={async (value) => {
                        const sliceServiceType = Number.parseInt(value)
                        
                        setValue("sliceServiceType", sliceServiceType)
                        setFormServiceType(sliceServiceType) // Update manual state
                        
                        const sliceName = watch("name") || ""
                        
                        if (sliceName) {
                          fetchAutoDefaults(sliceName, sliceServiceType)
                          
                          // Auto-generate slice differentiator
                          const generatedSD = await generateSliceDifferentiator(sliceName, sliceServiceType)
                          setValue("sliceDifferentiator", generatedSD)

                          // Check name existence with new service type
                          checkNameExists(sliceName, sliceServiceType)
                        }
                      }}
                    >
                      <SelectTrigger id="sliceServiceType" className="h-12 border-2 border-gray-200 focus:border-primary-500">
                        <SelectValue placeholder="Select service type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1" className="py-3">
                          <div className="flex items-center space-x-3">
                            <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                            <span>1 - eMBB (Enhanced Mobile Broadband)</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="2" className="py-3">
                          <div className="flex items-center space-x-3">
                            <div className="w-3 h-3 bg-blue-400 rounded-full"></div>
                            <span>2 - URLLC (Ultra-Reliable Low Latency)</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="3" className="py-3">
                          <div className="flex items-center space-x-3">
                            <div className="w-3 h-3 bg-purple-400 rounded-full"></div>
                            <span>3 - mMTC (Massive Machine Type Communication)</span>
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.sliceServiceType && (
                      <p className="text-sm text-red-500 mt-1 flex items-center">
                        <span className="w-1 h-1 bg-red-500 rounded-full mr-2"></span>
                        {errors.sliceServiceType.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label
                      htmlFor="sliceDifferentiator"
                      className="text-sm font-semibold text-gray-700 flex items-center"
                    >
                      <span className="w-2 h-2 bg-green-400 rounded-full mr-2"></span>
                      Slice Differentiator (Auto-Generated)
                    </Label>
                    <div className="relative">
                      <Input
                        id="sliceDifferentiator"
                        {...register("sliceDifferentiator")}
                        placeholder="Auto-generated based on slice name and service type"
                        className="h-12 border-2 border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 transition-all duration-200 pr-20"
                        readOnly
                      />
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                        <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">
                          Auto
                        </Badge>
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Generated from slice name and service type to ensure uniqueness
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="slaProfileId" className="text-sm font-semibold text-gray-700 flex items-center">
                      <span className="w-2 h-2 bg-green-400 rounded-full mr-2"></span>
                      SLA Profile
                    </Label>
                    <div className="flex gap-2">
                      <Select 
                        value={watch("slaProfileId") ?? undefined} 
                        onValueChange={(value) => setValue("slaProfileId", value || undefined)}
                      >
                        <SelectTrigger id="slaProfileId" className="h-12 border-2 border-gray-200 focus:border-primary-500">
                          <SelectValue placeholder="Select SLA profile" />
                        </SelectTrigger>
                        <SelectContent>
                          {slaProfiles
                            .filter(profile => profile.status === 'ACTIVE')
                            .map((profile) => (
                            <SelectItem key={profile.id} value={profile.id} className="py-3">
                              {profile.name || `SLA Profile ${profile.id.substring(0, 8)}`}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {Boolean(watch("slaProfileId")) && (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            setValue("slaProfileId", undefined)
                            setSlaObjectives([])
                          }}
                          className="h-12 px-3 bg-red-600 hover:bg-red-700 text-white"
                          title="Clear SLA profile selection"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                    {errors.slaProfileId && (
                      <p className="text-sm text-red-500 mt-1 flex items-center">
                        <span className="w-1 h-1 bg-red-500 rounded-full mr-2"></span>
                        {errors.slaProfileId.message}
                      </p>
                    )}
                  </div>
                  

                </div>

                {/* User Prompt Section - Full Width */}
                <div className="space-y-2">
                  <Label htmlFor="userPrompt" className="text-sm font-semibold text-gray-700 flex items-center">
                    <span className="w-2 h-2 bg-purple-400 rounded-full mr-2"></span>
                    Enter your slice requirements or purpose
                  </Label>
                  <textarea
                    id="userPrompt"
                    value={userPrompt}
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setUserPrompt(e.target.value)}
                    placeholder="E.g. High reliability for emergency services, low latency for gaming, massive connectivity for IoT devices..."
                    className="w-full min-h-[40px] p-3 text-sm border-2 border-gray-200 rounded-lg focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all duration-200 resize-vertical"
                    aria-label="Enter your slice requirements or purpose"
                    rows={5}
                  />
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      onClick={() => {
                        console.log('🔘 Generate Requirements button clicked')
                        console.log('🔘 userPrompt:', userPrompt)
                        console.log('🔘 userPrompt.trim():', userPrompt.trim())
                        console.log('🔘 isGeneratingRequirements:', isGeneratingRequirements)
                        console.log('🔘 Button disabled:', !userPrompt.trim() || isGeneratingRequirements)
                        handleGenerateRequirements()
                      }}
                      disabled={!userPrompt.trim() || isGeneratingRequirements}
                      className="h-[35px] px-3 w-48 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2"
                      aria-label="Generate requirements based on user prompt"
                    >
                      {isGeneratingRequirements ? (
                        <div className="flex items-center gap-2">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          <span>Generating...</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Zap className="h-4 w-4" />
                          <span>Generate Requirements</span>
                        </div>
                      )}
                    </Button>
                  </div>
                  {userPrompt.trim() && (
                    <p className="text-xs text-gray-500 mt-1">
                      Click "Generate Requirements" to create slice parameters based on your description
                    </p>
                  )}
                </div>

                {/* Generated Requirements Display */}
                {generatedRequirements && generatedRequirements.selected_metrics && generatedRequirements.selected_metrics.length > 0 && (
                  <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-6 rounded-xl border border-green-200">
                    <div className="flex items-center justify-between mb-4">
                      <Label className="text-sm font-semibold text-gray-700 flex items-center">
                        <Zap className="h-4 w-4 mr-2 text-green-600" />
                        AI Generated Requirements
                      </Label>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="bg-green-100 text-green-800 border-green-300">
                          {generatedRequirements.confidenceScore || 'N/A'}% Confidence
                        </Badge>
                        {!watch("slaProfileId") && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => setShowProfileConfirmation(true)}
                            className="bg-green-600 hover:bg-green-700 text-white"
                          >
                            <Zap className="h-4 w-4 mr-2" />
                            Use it as Profile
                          </Button>
                        )}
                      </div>
                    </div>
                    
                    {generatedRequirements.reasoning && (
                      <div className="mb-4 p-3 bg-white rounded-lg border border-green-200">
                        <p className="text-sm text-gray-700">
                          <span className="font-semibold">Reasoning:</span> {generatedRequirements.reasoning}
                        </p>
                      </div>
                    )}
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Generated Metrics */}
                      <div className="space-y-3">
                        <h4 className="text-sm font-semibold text-gray-700">Generated Metrics</h4>
                        <div className="space-y-2">
                          {generatedRequirements.selected_metrics.map((metric: MetricResultDto, index: number) => (
                            <div key={index} className="flex justify-between text-sm">
                              <span className="text-gray-600">{metric.metric_name || metric.metric_type}:</span>
                              <span className="font-medium">{metric.target_value} {metric.unit}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      
                      {/* Metric Details */}
                      <div className="space-y-3">
                        <h4 className="text-sm font-semibold text-gray-700">Metric Details</h4>
                        <div className="space-y-2">
                          {generatedRequirements.selected_metrics.map((metric: MetricResultDto, index: number) => (
                            <div key={index} className="p-2 bg-white rounded border border-gray-200">
                              <div className="text-xs text-gray-500 mb-1">{metric.metric_type}</div>
                              <div className="text-sm font-medium">{metric.metric_name || 'N/A'}</div>
                              <div className="text-xs text-gray-600">
                                {metric.target_value} {metric.unit} | {metric.measurement_interval}
                              </div>
                              {metric.direction && (
                                <div className="text-xs text-blue-600">Direction: {metric.direction}</div>
                              )}
                              {metric.source_hint && (
                                <div className="text-xs text-green-600">Source: {metric.source_hint}</div>
                              )}
                              {metric.justification && (
                                <div className="text-xs text-purple-600">Justification: {metric.justification}</div>
                              )}
                              {metric.confidence && (
                                <div className="text-xs text-orange-600">Confidence: {metric.confidence}</div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Profile Matching Results */}
                {(() => {
                  console.log('🔍 UI DEBUG - showProfileMatching:', showProfileMatching)
                  console.log('🔍 UI DEBUG - profileMatchingResults:', profileMatchingResults)
                  console.log('🔍 UI DEBUG - isProfileMatchingInProgress:', isProfileMatchingInProgress)
                  return null
                })()}
                {isProfileMatchingInProgress && (
                  <div className="bg-purple-50 p-6 rounded-xl border border-purple-200 mt-4 flex items-center justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-purple-600 mr-3" />
                    <span className="text-purple-700 font-medium">Analyzing profiles for best match...</span>
                  </div>
                )}
                {showProfileMatching && profileMatchingResults && (
                  <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-6 rounded-xl border border-purple-200 mt-4">
                    <div className="flex items-center justify-between mb-4">
                      <Label className="text-sm font-semibold text-gray-700 flex items-center">
                        <Target className="h-4 w-4 mr-2 text-purple-600" />
                        Profile Matching Results
                      </Label>
                      <Badge variant="secondary" className="bg-purple-100 text-purple-800 border-purple-300">
                        {profileMatchingResults.results.length} Profiles Evaluated
                      </Badge>
                    </div>
                    
                    {profileMatchingResults.bestMatch && (
                      <div className="mb-4 p-4 bg-white rounded-lg border border-purple-200">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="text-sm font-semibold text-purple-900">🏆 Best Match</h4>
                          <Badge variant="default" className="bg-green-100 text-green-800 border-green-300">
                            Score: {profileMatchingResults.bestMatch.finalScore.toFixed(3)}
                          </Badge>
                        </div>
                        <div className="text-sm text-gray-700 mb-2">
                          <strong>{profileMatchingResults.bestMatch.profile.name}</strong>
                        </div>
                        <div className="grid grid-cols-3 gap-4 text-xs">
                          <div>
                            <span className="text-gray-500">Base Score:</span>
                            <div className="font-medium">{profileMatchingResults.bestMatch.baseScore.toFixed(3)}</div>
                          </div>
                          <div>
                            <span className="text-gray-500">Bonus:</span>
                            <div className="font-medium">{profileMatchingResults.bestMatch.bonus.toFixed(3)}</div>
                          </div>
                          <div>
                            <span className="text-gray-500">Final Score:</span>
                            <div className="font-medium">{profileMatchingResults.bestMatch.finalScore.toFixed(3)}</div>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    <div className="space-y-3">
                      <h4 className="text-sm font-semibold text-gray-700">All Matching Profiles</h4>
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {profileMatchingResults.results.map((result: any, index: number) => (
                          <div key={index} className="p-3 bg-white rounded border border-gray-200 hover:bg-gray-50 transition-colors">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-gray-900">{result.profile.name}</span>
                                {result.isRecommended && (
                                  <Badge variant="default" className="bg-green-100 text-green-800 border-green-300 text-xs">
                                    Recommended
                                  </Badge>
                                )}
                              </div>
                              <Badge variant="secondary" className="text-xs">
                                {result.finalScore.toFixed(3)}
                              </Badge>
                            </div>
                            
                            <div className="grid grid-cols-3 gap-2 text-xs text-gray-600">
                              <div>Base: {result.baseScore.toFixed(3)}</div>
                              <div>Bonus: {result.bonus.toFixed(3)}</div>
                              <div>Final: {result.finalScore.toFixed(3)}</div>
                            </div>
                            
                                                       {result.metricScores && result.metricScores.length > 0 && (
                             <div className="mt-2 pt-2 border-t border-gray-200">
                               <div className="text-xs text-gray-500 mb-1">Metric Scores:</div>
                               <div className="grid grid-cols-2 gap-1">
                                 {result.metricScores.slice(0, 4).map((metric: any, mIndex: number) => (
                                   <div key={mIndex} className="text-xs">
                                     <span className="text-gray-600">{metric.metricName}:</span>
                                     <span className="ml-1 font-medium">{metric.score.toFixed(3)}</span>
                                   </div>
                                 ))}
                               </div>
                             </div>
                           )}
                           
                           <div className="mt-2 flex justify-end">
                             <Button
                               type="button"
                               size="sm"
                               variant="outline"
                               onClick={() => {
                                 console.log('🎯 Using profile:', result.profile)
                                 
                                 // Set the SLA profile in the form
                                 setValue("slaProfileId", result.profile.id)
                                 
                                 // Load SLA objectives for the selected profile
                                 loadSlaObjectives(result.profile.id)
                                 
                                 // Hide profile matching results
                                 setShowProfileMatching(false)
                                 
                                 toast({
                                   title: "Profile Selected",
                                   description: `Selected "${result.profile.name}" as your SLA profile with a match score of ${result.finalScore.toFixed(3)}`,
                                   variant: "default",
                                 })
                               }}
                               className="text-xs px-2 py-1 h-6 border-purple-300 text-purple-600 hover:bg-purple-50"
                             >
                               Use This Profile
                             </Button>
                           </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div className="mt-4 flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setShowProfileMatching(false)}
                        variant="outline"
                        className="text-purple-600 border-purple-300 hover:bg-purple-50"
                      >
                        Hide Results
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          if (profileMatchingResults?.bestMatch) {
                            const bestProfile = profileMatchingResults.bestMatch.profile
                            console.log('🎯 Using best match profile:', bestProfile)
                            
                            // Set the SLA profile in the form
                            setValue("slaProfileId", bestProfile.id)
                            
                            // Load SLA objectives for the selected profile
                            loadSlaObjectives(bestProfile.id)
                            
                            // Hide profile matching results
                            setShowProfileMatching(false)
                            
                            toast({
                              title: "Profile Selected",
                              description: `Selected "${bestProfile.name}" as your SLA profile with a match score of ${profileMatchingResults.bestMatch.finalScore.toFixed(3)}`,
                              variant: "default",
                            })
                          }
                        }}
                        className="bg-purple-600 hover:bg-purple-700 text-white"
                      >
                        <Target className="h-4 w-4 mr-2" />
                        Use Best Match
                      </Button>
                    </div>
                  </div>
                )}

                {/* SLA Objectives Display */}
                {slaObjectives.length > 0 && (
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-200">
                    <Label className="text-sm font-semibold text-gray-700 mb-3 block">SLA Objectives</Label>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {slaObjectives.map((objective, index) => (
                        <div
                          key={index}
                          className="p-3 bg-white rounded-lg border border-blue-200 hover:bg-blue-50 transition-colors"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-semibold text-blue-900">{objective.metricName}</span>
                            <Badge variant="secondary" className="text-xs">
                              {objective.targetValue} {objective.unit}
                            </Badge>
                          </div>
                          
                          {/* AI/LLM Inference fields */}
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
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Auto-Detection Results */}
                {showAutoDefaults && autoDefaults && (
                  <Card className="border-blue-200 bg-blue-50">
                    <CardContent className="pt-6">
                      <div className="flex items-center gap-2 mb-4">
                        <Info className="h-5 w-5 text-blue-600" />
                        <h3 className="font-semibold text-blue-900">Auto-Detection Results</h3>
                        {gbrMbrLimits && gbrMbrLimits.warnings.length > 0 && (
                          <Badge variant="secondary" className="ml-auto bg-yellow-100 text-yellow-800 border-yellow-300">
                            <AlertTriangle className="h-3 w-3 mr-1" />
                            Limit Profile Not Defined
                          </Badge>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-700">📌 Slice Name:</span>
                          <span className="text-sm text-gray-900">{autoDefaults.sliceName}</span>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-700">📎 Detected Application Type:</span>
                          <Badge variant="secondary" className="text-xs">
                            {autoDefaults.detectedApplicationType}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-700">🔧 Detected Service Type:</span>
                          <Badge variant={autoDefaults.isAutoDetected ? "default" : "secondary"} className="text-xs">
                            {autoDefaults.sliceServiceTypeName}
                            {autoDefaults.isAutoDetected && " (Auto-detected)"}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-700">📊 Estimated Active Users:</span>
                          <div className="flex items-center gap-2">
                            <Input
                              type="number"
                              value={autoDefaults.estimatedUserCount}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                const newUserCount = parseInt(e.target.value) || 0
                                
                                // Check for user count warning
                                if (newUserCount > 1000000) {
                                  setUserCountWarning("User count exceeds 1,000,000 limit. Value will be capped to maximum.")
                                } else if (newUserCount > 500000) {
                                  setUserCountWarning("Large user count may affect performance calculations.")
                                } else {
                                  setUserCountWarning("")
                                }
                                
                                setAutoDefaults({
                                  ...autoDefaults,
                                  estimatedUserCount: newUserCount
                                })
                              }}
                              className={`w-24 h-8 text-sm font-semibold border focus:border-green-500 ${
                                userCountWarning ? 'border-orange-300 text-orange-700' : 'border-green-200 text-green-700'
                              }`}
                            />
                            <Button
                              type="button"
                              size="sm"
                              onClick={async () => {
                        const sliceName = watch("name") || ""
                                const sliceServiceType = watch("sliceServiceType") || 1
                                const userCount = autoDefaults.estimatedUserCount
                                
                                if (userCount > 0) {
                                  try {
                                    const result = await networkSlicesApi.getAutoDefaults(sliceName, sliceServiceType, userCount, selectedSlaProfileId || undefined)
                                    setAutoDefaults({
                                      ...result,
                                      estimatedUserCount: userCount
                                    })
                                    toast({
                                      title: "QoS values recalculated",
                                      description: `Recalculated for ${userCount.toLocaleString()} users`,
                                    })
                                  } catch (error) {
                                    console.error('Error recalculating QoS values:', error)
                                    toast({
                                      title: "Error",
                                      description: "Failed to recalculate QoS values",
                                      variant: "destructive",
                                    })
                                  }
                                }
                              }}
                              className="h-8 px-2 text-xs bg-green-600 hover:bg-green-700"
                            >
                              ↻
                            </Button>
                          </div>
                        </div>
                        {userCountWarning && (
                          <div className="flex items-center gap-1 mt-1 text-xs text-orange-600">
                            <AlertTriangle className="h-3 w-3" />
                            <span>{userCountWarning}</span>
                          </div>
                        )}
                        

                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                        <div className="flex items-center gap-2">
                          <Zap className="h-4 w-4 text-yellow-600" />
                          <div>
                            <div className="text-xs text-gray-600">GBR</div>
                            <div className="text-sm font-semibold">{autoDefaults.autoDefaults.gbrKbps.toLocaleString()} Kbps</div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Activity className="h-4 w-4 text-purple-600" />
                          <div>
                            <div className="text-xs text-gray-600">MBR</div>
                            <div className="text-sm font-semibold">{autoDefaults.autoDefaults.mbrKbps.toLocaleString()} Kbps</div>
                          </div>
                        </div>
                        
                        {!slaObjectives.some(obj => obj.metricName.toLowerCase().includes('latency')) && (
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-red-600" />
                            <div>
                              <div className="text-xs text-gray-600">Latency</div>
                              <div className="text-sm font-semibold">{autoDefaults.autoDefaults.latencyRequirementMs} ms</div>
                            </div>
                          </div>
                        )}
                        
                        {!slaObjectives.some(obj => obj.metricName.toLowerCase().includes('reliability')) && (
                          <div className="flex items-center gap-2">
                            <Shield className="h-4 w-4 text-blue-600" />
                            <div>
                              <div className="text-xs text-gray-600">Reliability</div>
                              <div className="text-sm font-semibold">{autoDefaults.autoDefaults.reliability}%</div>
                            </div>
                          </div>
                        )}

                        {!slaObjectives.some(obj => obj.metricName.toLowerCase().includes('packet') || obj.metricName.toLowerCase().includes('loss')) && (
                          <div className="flex items-center gap-2">
                            <AlertTriangle className="h-4 w-4 text-red-600" />
                            <div>
                              <div className="text-xs text-gray-600">Packet Loss Rate</div>
                              <div className="text-sm font-semibold">{autoDefaults.autoDefaults.packetLossRate}%</div>
                              {autoDefaults.autoDefaults.isEstimated && (
                                <div className="text-xs text-purple-600">estimated</div>
                              )}
                            </div>
                          </div>
                        )}
                        
                        <div className="flex items-center gap-2">
                          <Target className="h-4 w-4 text-orange-600" />
                          <div>
                            <div className="text-xs text-gray-600">Priority</div>
                            <div className="text-sm font-semibold">
                              {autoDefaults.autoDefaults.priority}
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Shield className="h-4 w-4 text-purple-600" />
                          <div>
                            <div className="text-xs text-gray-600">Isolation</div>
                            <div className="text-sm font-semibold">
                              {autoDefaults.autoDefaults.isolation}
                            </div>
                            {autoDefaults.isolationReason && (
                              <div className="text-xs text-gray-500 mt-1">
                                {autoDefaults.isolationReason}
                              </div>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Settings className="h-4 w-4 text-indigo-600" />
                          <div>
                            <div className="text-xs text-gray-600">Scheduler</div>
                            <div className="text-sm font-semibold">
                              {autoDefaults.autoDefaults.scheduler}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="text-sm text-gray-600">
                          🛠 Click "Apply Auto-Defaults" to activate advanced mode and fill all QoS parameters
                          {slaObjectives.length > 0 && (
                            <div className="text-xs text-blue-600 mt-1">
                              Note: Values already defined in SLA objectives are not shown here
                            </div>
                          )}
                        </div>
                        <Button 
                          type="button" 
                          size="sm" 
                          onClick={() => applyAutoDefaults()}
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          Apply Auto-Defaults
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {autoDefaultsLoading && (
                  <Card className="border-gray-200 bg-gray-50">
                    <CardContent className="pt-6">
                      <div className="flex items-center gap-2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                        <span className="text-sm text-gray-600">Analyzing slice name and detecting optimal settings...</span>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Coverage Areas Section - HCI Improved */}
                <div className="space-y-2 relative">
                  <Label className="text-sm font-semibold text-gray-700 flex items-center">
                    <span className="w-2 h-2 bg-green-400 rounded-full mr-2"></span>
                    Coverage Area
                  </Label>
                  

                  
                  {/* Main Dropdown Container */}
                  <div
                    ref={dropdownRef}
                    tabIndex={0}
                    className={`min-h-12 border-2 rounded-lg px-3 flex items-center cursor-pointer bg-white focus:ring-2 focus:ring-blue-200 relative transition-all duration-200 ${
                      dropdownOpen ? 'border-blue-400 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => setDropdownOpen((open) => !open)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setDropdownOpen((open) => !open)
                      } else if (e.key === 'Escape') {
                        setDropdownOpen(false)
                      }
                    }}
                    role="combobox"
                    aria-expanded={dropdownOpen}
                    aria-haspopup="listbox"
                    aria-label="Select coverage areas"
                  >
                    {/* Search Input - Always visible when dropdown is open */}
                    {dropdownOpen && (
                      <input
                        type="text"
                        className="flex-1 bg-transparent outline-none border-none text-gray-700 placeholder-gray-400 min-w-0"
                        placeholder="Search cities..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            setDropdownOpen(false)
                            setSearchTerm("")
                          }
                        }}
                        readOnly={false}
                        style={{ minWidth: 0 }}
                        autoFocus
                      />
                    )}
                    
                    {/* Placeholder when dropdown closed */}
                    {!dropdownOpen && (
                      <span className="flex-1 text-gray-400">
                        {selectedCities.length > 0 ? `${selectedCities.length} cities selected` : "Click to select cities"}
                      </span>
                    )}
                    
                    {/* Dropdown Arrow */}
                    <svg 
                      className={`w-4 h-4 ml-auto transition-transform duration-200 flex-shrink-0 ${dropdownOpen ? 'rotate-180 text-blue-600' : 'text-gray-400'}`} 
                      fill="none" 
                      stroke="currentColor" 
                      strokeWidth="2" 
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                    
                    {/* Dropdown Menu */}
                    {dropdownOpen && (
                      <div 
                        className="absolute left-0 top-full mt-1 z-50 w-full max-h-60 overflow-y-auto bg-white border border-gray-200 rounded-lg shadow-xl opacity-100 transition-opacity duration-200"
                        role="listbox"
                        aria-label="Available cities"
                        onMouseDown={(e) => e.preventDefault()} // Prevent blur when clicking inside
                        style={{ 
                          maxHeight: '240px',
                          minHeight: '120px'
                        }}
                      >
                        {/* Header with Clear All button */}
                        {selectedCities.length > 0 && (
                          <div className="sticky top-0 bg-gray-50 border-b border-gray-200 p-2 flex items-center justify-between">
                            <span className="text-xs font-medium text-gray-600">
                              {selectedCities.length} selected
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                setSelectedCities([])
                                setValue("coverageAreas", [])
                              }}
                              className="text-xs text-red-600 hover:text-red-800 hover:bg-red-50 px-2 py-1 rounded transition-colors"
                            >
                              Clear All
                            </button>
                          </div>
                        )}
                        
                        {/* Cities List - Selected cities at top with search filtering */}
                        <div className="p-2">
                          {(() => {
                            // Filter cities based on search term - only cities that start with search term
                            const filteredCities = turkishCities.filter(city => 
                              city.toLowerCase().startsWith(searchTerm.toLowerCase())
                            )
                            
                            if (filteredCities.length === 0) {
                              return (
                                <div className="p-3 text-center text-gray-500 text-sm">
                                  {searchTerm ? `No cities found matching "${searchTerm}"` : "No cities available"}
                                </div>
                              )
                            }
                            
                            // Sort cities: selected first, then unselected
                            const sortedCities = [...filteredCities].sort((a, b) => {
                              const aSelected = selectedCities.includes(a)
                              const bSelected = selectedCities.includes(b)
                              if (aSelected && !bSelected) return -1
                              if (!aSelected && bSelected) return 1
                              return a.localeCompare(b) // Alphabetical order within each group
                            })
                            
                            return sortedCities.map((city) => {
                              const isSelected = selectedCities.includes(city)
                              return (
                                <div 
                                  key={city} 
                                  className={`flex items-center space-x-2 p-2 rounded cursor-pointer transition-colors ${
                                    isSelected 
                                      ? 'bg-blue-50 border border-blue-200' 
                                      : 'hover:bg-gray-50'
                                  }`}
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleCityChange(city, !isSelected)
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      e.preventDefault()
                                      handleCityChange(city, !isSelected)
                                    }
                                  }}
                                  role="option"
                                  aria-selected={isSelected}
                                  tabIndex={0}
                                >
                                  <input
                                    type="checkbox"
                                    id={`city-${city}`}
                                    checked={isSelected}
                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                      e.stopPropagation()
                                      handleCityChange(city, e.target.checked)
                                    }}
                                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded cursor-pointer"
                                  />
                                  <Label 
                                    htmlFor={`city-${city}`} 
                                    className={`text-sm cursor-pointer flex-1 ${
                                      isSelected ? 'font-medium text-blue-900' : 'text-gray-700'
                                    }`}
                                  >
                                    {city}
                                  </Label>
                                  {isSelected && (
                                    <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                    </svg>
                                  )}
                                </div>
                              )
                            })
                          })()}
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {/* Error Message */}
                  {errors.coverageAreas && (
                    <p className="text-sm text-red-600 mt-1 flex items-center">
                      <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      {errors.coverageAreas.message as string}
                    </p>
                  )}
                </div>
                
                {/* Full Selected Cities Display - Below Dropdown */}
                {selectedCities.length > 0 && (
                  <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-blue-900">
                        Selected Cities ({selectedCities.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCities([])
                          setValue("coverageAreas", [])
                        }}
                        className="text-xs text-red-600 hover:text-red-800 hover:bg-red-100 px-2 py-1 rounded transition-colors"
                      >
                        Clear All
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selectedCities.map((city) => (
                        <span
                          key={city}
                          className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800 border border-blue-300 shadow-sm"
                        >
                          {city}
                          <button
                            type="button"
                            onClick={() => handleCityChange(city, false)}
                            className="ml-2 hover:bg-blue-200 rounded-full p-0.5 transition-colors"
                            aria-label={`Remove ${city}`}
                          >
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                            </svg>
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                

                

              </CardContent>
            </Card>

            {/* Advanced Settings Toggle */}
            <Card className="border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
              <CardContent className="p-8">
                <div className="flex items-center justify-between p-6 bg-gradient-to-r from-yellow-50 to-amber-50 rounded-xl border border-yellow-200">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-yellow-400 to-amber-500 rounded-xl flex items-center justify-center shadow-lg">
                      <Settings className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-3">
                        <Switch
                          id="showAdvancedSettings"
                          checked={isAdvancedMode}
                          onCheckedChange={(checked) => setValue("isAdvancedMode", checked)}
                          className="data-[state=checked]:bg-blue-600"
                        />
                        <Label
                          htmlFor="showAdvancedSettings"
                          className="text-lg font-semibold text-gray-800 cursor-pointer"
                        >
                          Show advanced settings
                        </Label>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        For resource profiles, NF capacities, and detailed slice parameters
                      </p>
                    </div>
                  </div>
                </div>

                {isAdvancedMode && (
                  <div className="mt-8 space-y-8 animate-fade-in">
                    {/* Rule-based NF Instance Selection Section */}
                    <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-8 rounded-2xl border border-purple-200">
                      <div className="flex items-center space-x-3 mb-6">
                        <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                          <Shield className="w-5 h-5 text-white" />
                        </div>
                        <Label className="text-xl font-bold text-gray-800">Rule-based NF Instance Selection</Label>
                      </div>

                      <div className="space-y-6">
                        <div className="p-6 bg-white rounded-xl border border-gray-200 shadow-sm">
                          <div className="space-y-4">
                            <Label className="text-sm font-semibold text-gray-700">
                              Detected Application Type
                            </Label>
                            <div className="h-11 border-2 border-gray-200 rounded-md px-3 py-2 bg-gray-50 flex items-center">
                              <span className="text-gray-600">
                                {(autoDefaults?.detectedApplicationType || autoDefaults?.autoDefaults?.detectedApplicationType)
                                  ? (autoDefaults.detectedApplicationType || autoDefaults.autoDefaults?.detectedApplicationType).replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())
                                  : "Application type will be auto-detected from slice name"
                                }
                              </span>
                            </div>
                            
                            <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                              <Label className="text-sm font-semibold text-gray-700 mb-3 block">
                                NF Instance Rules
                              </Label>
                              <p className="text-sm text-blue-700 mb-3">
                                NF instance counts are automatically determined based on the detected application type and slice type using rule-based configuration.
                              </p>
                              
                              {(autoDefaults?.detectedApplicationType || autoDefaults?.autoDefaults?.detectedApplicationType) && 
                               (autoDefaults?.detectedSliceType || autoDefaults?.autoDefaults?.detectedSliceType) && (
                                <div className="mt-3 p-3 bg-white rounded border border-blue-300">
                                                                      <div className="flex items-center justify-between mb-3">
                                      <p className="text-sm text-blue-800">
                                        <strong>Detected:</strong> {(autoDefaults.detectedApplicationType || autoDefaults.autoDefaults?.detectedApplicationType).replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())} → {autoDefaults.detectedSliceType || autoDefaults.autoDefaults?.detectedSliceType}
                                      </p>
                                    </div>
                                  
                                  {nfInstancesLoading ? (
                                    <div className="flex items-center space-x-2 text-sm text-blue-600">
                                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                                      <span>Loading NF instances...</span>
                                    </div>
                                  ) : nfInstances ? (
                                    <div className="mt-3">
                                      <p className="text-xs text-blue-600 mb-2 font-medium">NF Instance Counts:</p>
                                      <div className="grid grid-cols-3 gap-3">
                                        <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-3 rounded-lg border border-blue-200">
                                          <div className="text-center">
                                            <div className="text-lg font-bold text-blue-700">{nfInstances.AMF || 0}</div>
                                            <div className="text-xs text-blue-600 font-medium">AMF</div>
                                          </div>
                                        </div>
                                        <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-3 rounded-lg border border-green-200">
                                          <div className="text-center">
                                            <div className="text-lg font-bold text-green-700">{nfInstances.SMF || 0}</div>
                                            <div className="text-xs text-green-600 font-medium">SMF</div>
                                          </div>
                                        </div>
                                        <div className="bg-gradient-to-r from-orange-50 to-red-50 p-3 rounded-lg border border-orange-200">
                                          <div className="text-center">
                                            <div className="text-lg font-bold text-orange-700">{nfInstances.UPF || 0}</div>
                                            <div className="text-xs text-orange-600 font-medium">UPF</div>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="text-sm text-blue-600">
                                      NF instances will be determined automatically
                                      <br />
                                      <span className="text-xs text-gray-500">
                                        Debug: nfInstances = {JSON.stringify(nfInstances)}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <Separator className="my-8" />

                    {/* Advanced Slice Parameters */}
                    <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-8 rounded-2xl border border-green-200">
                      <div className="flex items-center space-x-3 mb-6">
                        <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg flex items-center justify-center">
                          <Network className="w-5 h-5 text-white" />
                        </div>
                        <Label className="text-xl font-bold text-gray-800">Advanced Slice Parameters</Label>
                      </div>

                      <div className="space-y-6">
                        {/* Application Type Selection */}
                        <div className="space-y-2">
                          <Label htmlFor="applicationType" className="text-sm font-semibold text-gray-700">
                            Application Type
                          </Label>
                          <Select 
                            value={watch("applicationType")} 
                            onValueChange={(value) => setValue("applicationType", value)}
                          >
                            <SelectTrigger id="applicationType" className="h-11 border-2 border-gray-200 focus:border-green-500">
                              <SelectValue placeholder="Select application type" />
                            </SelectTrigger>
                            <SelectContent>
                              {applicationTypes.map((type) => (
                                <SelectItem key={type} value={type} className="py-3">
                                  {type.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <p className="text-xs text-gray-500 mt-1">
                            Select application type for rule-based NF instance selection
                          </p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          {gbrMbrValidationLoading && (
                            <div className="col-span-3 flex items-center justify-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                              <div className="flex items-center space-x-2 text-blue-600">
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                                <span className="text-sm">Validating GBR/MBR limits...</span>
                              </div>
                            </div>
                          )}
                          <div className="space-y-2">
                            <Label htmlFor="bandwidthMhz" className="text-sm font-semibold text-gray-700">
                              Bandwidth (MHz)
                            </Label>
                            <Input
                              id="bandwidthMhz"
                              type="number"
                              {...register("bandwidthMhz", { valueAsNumber: true })}
                              placeholder="20"
                              min="0"
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                checkNegativeValue("bandwidthMhz", e.target.value);
                              }}
                              className={`h-11 border-2 focus:border-green-500 ${
                                negativeWarnings.bandwidthMhz 
                                  ? "border-orange-300 bg-orange-50" 
                                  : "border-gray-200"
                              }`}
                            />
                            {negativeWarnings.bandwidthMhz && (
                              <p className="text-sm text-orange-600 flex items-center gap-1">
                                <span className="w-2 h-2 bg-orange-400 rounded-full"></span>
                                Negative values are not allowed
                              </p>
                            )}
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="gbrKbps" className="text-sm font-semibold text-gray-700">
                              GBR (Kbps)
                            </Label>
                            <Input
                              id="gbrKbps"
                              type="number"
                              {...register("gbrKbps", { valueAsNumber: true })}
                              placeholder="1000"
                              min="0"
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                checkNegativeValue("gbrKbps", e.target.value);
                                const mbrValue = watch("mbrKbps")?.toString() || "";
                                validateMbrGbr(mbrValue, e.target.value);
                                validatePositiveValue("gbrKbps", e.target.value);
                              }}
                              className={`h-11 border-2 focus:border-green-500 ${
                                negativeWarnings.gbrKbps 
                                  ? "border-orange-300 bg-orange-50" 
                                  : gbrMbrLimits && !gbrMbrLimits.isValid && gbrMbrLimits.errors.some((e: string) => e.includes("GBR"))
                                    ? "border-red-500 bg-red-50" 
                                    : "border-gray-200"
                              }`}
                            />
                            {negativeWarnings.gbrKbps && (
                              <p className="text-sm text-orange-600 flex items-center gap-1">
                                <span className="w-2 h-2 bg-orange-400 rounded-full"></span>
                                Negative values are not allowed
                              </p>
                            )}
                                                            {gbrMbrLimits && !gbrMbrLimits.isValid && gbrMbrLimits.errors.some((e: string) => e.includes("GBR")) && (
                                  <p className="text-sm text-red-600 flex items-center gap-1">
                                    <span className="w-2 h-2 bg-red-400 rounded-full"></span>
                                    {gbrMbrLimits.errors.find((e: string) => e.includes("GBR"))}
                                  </p>
                                )}
                            {gbrMbrLimits?.limits && (
                              <p className="text-xs text-gray-500">
                                Max: {gbrMbrLimits.limits.maxTotalGbr.toLocaleString()} Kbps ({gbrMbrLimits.limits.maxGbrPerUser.toLocaleString()} Kbps/user)
                              </p>
                            )}
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="mbrKbps" className="text-sm font-semibold text-gray-700">
                              MBR (Kbps)
                            </Label>
                            <Input
                              id="mbrKbps"
                              type="number"
                              {...register("mbrKbps", { valueAsNumber: true })}
                              placeholder="5000"
                              min="0"
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                checkNegativeValue("mbrKbps", e.target.value);
                                const gbrValue = watch("gbrKbps")?.toString() || "";
                                validateMbrGbr(e.target.value, gbrValue);
                                validatePositiveValue("mbrKbps", e.target.value);
                              }}
                              className={`h-11 border-2 focus:border-green-500 ${
                                negativeWarnings.mbrKbps 
                                  ? "border-orange-300 bg-orange-50" 
                                  : gbrMbrLimits && !gbrMbrLimits.isValid && gbrMbrLimits.errors.some((e: string) => e.includes("MBR"))
                                    ? "border-red-500 bg-red-50" 
                                    : "border-gray-200"
                              }`}
                            />
                            {negativeWarnings.mbrKbps && (
                              <p className="text-sm text-orange-600 flex items-center gap-1">
                                <span className="w-2 h-2 bg-orange-400 rounded-full"></span>
                                Negative values are not allowed
                              </p>
                            )}
                            {customErrors.mbrKbps && (
                              <p className="text-sm text-red-600 mt-1">{customErrors.mbrKbps}</p>
                            )}
                            {gbrMbrLimits && !gbrMbrLimits.isValid && gbrMbrLimits.errors.some((e: string) => e.includes("MBR")) && (
                              <p className="text-sm text-red-600 flex items-center gap-1">
                                <span className="w-2 h-2 bg-red-400 rounded-full"></span>
                                {gbrMbrLimits.errors.find((e: string) => e.includes("MBR"))}
                              </p>
                            )}
                            {gbrMbrLimits?.limits && (
                              <p className="text-xs text-gray-500">
                                Max: {gbrMbrLimits.limits.maxTotalMbr.toLocaleString()} Kbps ({gbrMbrLimits.limits.maxMbrPerUser.toLocaleString()} Kbps/user)
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          <div className="space-y-2">
                            <Label htmlFor="latencyRequirementMs" className="text-sm font-semibold text-gray-700">
                              Latency (ms)
                            </Label>
                            <Input
                              id="latencyRequirementMs"
                              type="number"
                              {...register("latencyRequirementMs", { valueAsNumber: true })}
                              placeholder="10"
                              step="0.001"
                              min="0"
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                checkNegativeValue("latencyRequirementMs", e.target.value);
                              }}
                              className={`h-11 border-2 focus:border-green-500 ${
                                negativeWarnings.latencyRequirementMs 
                                  ? "border-orange-300 bg-orange-50" 
                                  : "border-gray-200"
                              }`}
                            />
                            {negativeWarnings.latencyRequirementMs && (
                              <p className="text-sm text-orange-600 flex items-center gap-1">
                                <span className="w-2 h-2 bg-orange-400 rounded-full"></span>
                                Negative values are not allowed
                              </p>
                            )}
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="reliability" className="text-sm font-semibold text-gray-700">
                              Reliability (%)
                            </Label>
                            <Input
                              id="reliability"
                              type="number"
                              {...register("reliability", { 
                                valueAsNumber: true,
                                min: { value: 0, message: "Reliability cannot be less than 0" },
                                max: { value: 99.9999999999999, message: "Reliability must be less than 100" },
                                validate: (value) => {
                                  if (value === undefined || value === null) return true;
                                  if (value < 0) return "Reliability cannot be less than 0";
                                  if (value >= 100) return "Reliability must be less than 100";
                                  return true;
                                }
                              })}
                              placeholder="99.9"
                              step="0.001"
                              min="0"
                              max="99.9999999999999"
                              onBlur={(e) => {
                                const value = parseFloat(e.target.value);
                                if (isNaN(value) || value < 0) {
                                  e.target.value = "0";
                                  setValue("reliability", 0);
                                } else if (value >= 100) {
                                  e.target.value = "99.9999999999999";
                                  setValue("reliability", 99.9999999999999);
                                }
                              }}
                              onChange={async (e) => {
                                const value = parseFloat(e.target.value);
                                if (!isNaN(value) && value >= 100) {
                                  e.target.value = "99.9999999999999";
                                  setValue("reliability", 99.9999999999999);
                                }
                                // Check for negative values
                                checkNegativeValue("reliability", e.target.value);
                                
                                // Recalculate packet loss rate if value is valid
                                if (!isNaN(value) && value >= 0 && value < 100) {
                                  // Add a small delay to avoid too many API calls
                                  setTimeout(() => {
                                    recalculatePacketLossRate(value);
                                  }, 500);
                                }
                                
                                // Validate reliability + packet loss rate
                                const packetLossValue = watch("packetLossRate")?.toString() || "";
                                validateReliabilityPacketLoss(e.target.value, packetLossValue);
                              }}
                              className={`h-11 border-2 focus:border-green-500 ${
                                negativeWarnings.reliability 
                                  ? "border-orange-300 bg-orange-50" 
                                  : "border-gray-200"
                              }`}
                            />
                            {negativeWarnings.reliability && (
                              <p className="text-sm text-orange-600 flex items-center gap-1">
                                <span className="w-2 h-2 bg-orange-400 rounded-full"></span>
                                Negative values are not allowed
                              </p>
                            )}
                            {errors.reliability && (
                              <p className="text-sm text-red-600">{errors.reliability.message}</p>
                            )}
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="packetLossRate" className="text-sm font-semibold text-gray-700">
                              Packet Loss Rate (%)
                            </Label>
                            <Input
                              id="packetLossRate"
                              type="number"
                              {...register("packetLossRate", { valueAsNumber: true })}
                              placeholder="0.1"
                              step="0.001"
                              min="0"
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                checkNegativeValue("packetLossRate", e.target.value);
                                const reliabilityValue = watch("reliability")?.toString() || "";
                                validateReliabilityPacketLoss(reliabilityValue, e.target.value);
                              }}
                              className={`h-11 border-2 focus:border-green-500 ${
                                negativeWarnings.packetLossRate 
                                  ? "border-orange-300 bg-orange-50" 
                                  : "border-gray-200"
                              }`}
                            />
                            {negativeWarnings.packetLossRate && (
                              <p className="text-sm text-orange-600 flex items-center gap-1">
                                <span className="w-2 h-2 bg-orange-400 rounded-full"></span>
                                Negative values are not allowed
                              </p>
                            )}
                            {customErrors.packetLossRate && (
                              <p className="text-sm text-red-600 mt-1">{customErrors.packetLossRate}</p>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                          <div className="space-y-2">
                            <Label htmlFor="priority" className="text-sm font-semibold text-gray-700">
                              Priority
                            </Label>
                            <Select value={watch("priority")} onValueChange={(value) => setValue("priority", value as any)}>
                              <SelectTrigger id="priority" className="h-11 border-2 border-gray-200 focus:border-green-500">
                                <SelectValue placeholder="Select priority" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Level1" className="py-3">
                                  <div className="flex items-center space-x-2">
                                    <div className="w-3 h-3 bg-red-400 rounded-full"></div>
                                    <span>Level 1 - Critical</span>
                                  </div>
                                </SelectItem>
                                <SelectItem value="Level2" className="py-3">
                                  <div className="flex items-center space-x-2">
                                    <div className="w-3 h-3 bg-yellow-400 rounded-full"></div>
                                    <span>Level 2 - High</span>
                                  </div>
                                </SelectItem>
                                <SelectItem value="Level3" className="py-3">
                                  <div className="flex items-center space-x-2">
                                    <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                                    <span>Level 3 - Normal</span>
                                  </div>
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="isolation" className="text-sm font-semibold text-gray-700">
                              Isolation
                            </Label>
                            <Select value={watch("isolation")} onValueChange={(value) => setValue("isolation", value as any)}>
                              <SelectTrigger id="isolation" className="h-11 border-2 border-gray-200 focus:border-green-500">
                                <SelectValue placeholder="Select isolation" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Shared" className="py-3">
                                  <div className="flex items-center space-x-2">
                                    <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                                    <span>Shared Isolation</span>
                                  </div>
                                </SelectItem>
                                <SelectItem value="Soft" className="py-3">
                                  <div className="flex items-center space-x-2">
                                    <div className="w-3 h-3 bg-yellow-400 rounded-full"></div>
                                    <span>Soft Isolation</span>
                                  </div>
                                </SelectItem>
                                <SelectItem value="Hard" className="py-3">
                                  <div className="flex items-center space-x-2">
                                    <div className="w-3 h-3 bg-red-400 rounded-full"></div>
                                    <span>Hard Isolation</span>
                                  </div>
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="scheduler" className="text-sm font-semibold text-gray-700">
                              Scheduler
                            </Label>
                            <Select value={watch("scheduler")} onValueChange={(value) => setValue("scheduler", value as any)}>
                              <SelectTrigger id="scheduler" className="h-11 border-2 border-gray-200 focus:border-green-500">
                                <SelectValue placeholder="Select scheduler" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="WeightedRoundRobin" className="py-3">
                                  <div className="flex items-center space-x-2">
                                    <div className="w-3 h-3 bg-red-400 rounded-full"></div>
                                    <span>Weighted RR</span>
                                  </div>
                                </SelectItem>
                                <SelectItem value="RoundRobin" className="py-3">
                                  <div className="flex items-center space-x-2">
                                    <div className="w-3 h-3 bg-yellow-400 rounded-full"></div>
                                    <span>Round Robin</span>
                                  </div>
                                </SelectItem>
                                <SelectItem value="ProportionalFair" className="py-3">
                                  <div className="flex items-center space-x-2">
                                    <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                                    <span>Prop. Fair</span>
                                  </div>
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="chargingPolicy" className="text-sm font-semibold text-gray-700">
                              Charging Policy
                            </Label>
                            <Select value={watch("chargingPolicy")} onValueChange={(value) => setValue("chargingPolicy", value as any)}>
                              <SelectTrigger id="chargingPolicy" className="h-11 border-2 border-gray-200 focus:border-green-500">
                                <SelectValue placeholder="Select charging policy" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Subscription" className="py-3">
                                  <div className="flex items-center space-x-2">
                                    <div className="w-3 h-3 bg-blue-400 rounded-full"></div>
                                    <span>Subscription</span>
                                  </div>
                                </SelectItem>
                                <SelectItem value="UsageBased" className="py-3">
                                  <div className="flex items-center space-x-2">
                                    <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                                    <span>Usage Based</span>
                                  </div>
                                </SelectItem>
                                <SelectItem value="FlatRate" className="py-3">
                                  <div className="flex items-center space-x-2">
                                    <div className="w-3 h-3 bg-purple-400 rounded-full"></div>
                                    <span>Flat Rate</span>
                                  </div>
                                </SelectItem>
                                <SelectItem value="Prepaid" className="py-3">
                                  <div className="flex items-center space-x-2">
                                    <div className="w-3 h-3 bg-orange-400 rounded-full"></div>
                                    <span>Prepaid</span>
                                  </div>
                                </SelectItem>
                                <SelectItem value="Postpaid" className="py-3">
                                  <div className="flex items-center space-x-2">
                                    <div className="w-3 h-3 bg-red-400 rounded-full"></div>
                                    <span>Postpaid</span>
                                  </div>
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="flex flex-col space-y-4 pt-8">
              {/* Validation Info */}
              <div className="flex items-center justify-between text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                    <span>Required for draft</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="w-2 h-2 bg-yellow-500 rounded-full"></span>
                    <span>Auto-detected</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                    <span>Required for activation</span>
                  </div>
                </div>
                <div className="text-xs text-gray-500">
                  {isNameTaken && (
                    <span className="text-red-600">⚠️ Slice name already exists for this service type</span>
                  )}
                  {!isNameTaken && !isRequiredFieldsValid && (
                    <span className="text-red-600">⚠️ Please fill all required fields (Name and Service Type)</span>
                  )}
                  {!isNameTaken && isRequiredFieldsValid && !canCreateActive && (
                    <span className="text-orange-600">⚠️ For activation: Select coverage areas and SLA profile</span>
                  )}
                  {!isNameTaken && isRequiredFieldsValid && canCreateActive && (
                    <span className="text-green-600">✅ All requirements met for activation</span>
                  )}
                </div>
              </div>
              
              <div className="flex justify-end space-x-4">
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                className="px-8 py-3 h-12 border-2 border-gray-300 hover:border-gray-400 hover:bg-gray-50 transition-all duration-200 bg-transparent"
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={loading || Object.values(negativeWarnings).some(warning => warning) || !canCreateDraft || isNameTaken}
                onClick={() => setShowDraftConfirm(true)}
                className="px-8 py-3 h-12 bg-gradient-to-r from-blue-600 to-blue-800 hover:shadow-xl hover:scale-105 transition-all duration-200 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Saving...</span>
                  </div>
                ) : (
                  "Save as Draft"
                )}
              </Button>
              <Button
                type="button"
                disabled={loading || Object.values(negativeWarnings).some(warning => warning) || !canCreateActive || isNameTaken}
                onClick={() => setShowActiveConfirm(true)}
                className="px-8 py-3 h-12 bg-gradient-to-r from-green-600 to-green-800 hover:shadow-xl hover:scale-105 transition-all duration-200 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Creating...</span>
                  </div>
                ) : (
                  "Create & Activate Slice"
                )}
              </Button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Draft Confirmation Dialog */}
      <ConfirmDialog
        open={showDraftConfirm}
        onOpenChange={setShowDraftConfirm}
                  title="Save as Draft"
                        description="Are you sure you want to save this hybrid slice as draft? The slice will not be ready for use until it is activated later."
        onConfirm={handleDraftConfirm}
        cancelText="Cancel"
        confirmText="Save as Draft"
        variant="default"
      />

      {/* Active Confirmation Dialog */}
      <ConfirmDialog
        open={showActiveConfirm}
        onOpenChange={setShowActiveConfirm}
        title="Create & Activate Slice"
        description="Are you sure you want to create and activate this hybrid slice? The slice will be ready for use immediately."
        onConfirm={handleActiveConfirm}
        cancelText="Cancel"
        confirmText="Create & Activate Slice"
        variant="default"
      />

      {/* Profile Creation Confirmation Dialog */}
      <Dialog open={showProfileConfirmation} onOpenChange={setShowProfileConfirmation}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-green-600" />
              Create SLA Profile from Generated Metrics
            </DialogTitle>
            <DialogDescription>
              Review the generated metrics and confirm to create a new SLA profile. You can modify the profile details below.
            </DialogDescription>
          </DialogHeader>
          
          {pendingProfileData && (
            <div className="space-y-6">
              {/* Profile Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="profileName">Profile Name</Label>
                  <Input
                    id="profileName"
                    value={pendingProfileData.name}
                    onChange={(e) => setPendingProfileData({
                      ...pendingProfileData,
                      name: e.target.value
                    })}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="adjustmentFrequency">Adjustment Frequency</Label>
                  <Select
                    value={pendingProfileData.adjustmentFrequency}
                    onValueChange={(value) => setPendingProfileData({
                      ...pendingProfileData,
                      adjustmentFrequency: value
                    })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PT1H">1 Hour</SelectItem>
                      <SelectItem value="PT6H">6 Hours</SelectItem>
                      <SelectItem value="P1D">1 Day</SelectItem>
                      <SelectItem value="P1W">1 Week</SelectItem>
                      <SelectItem value="P1M">1 Month</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Generated Objectives Preview */}
              <div>
                <Label className="text-sm font-semibold mb-3 block">Generated Objectives ({pendingProfileData.objectives.length})</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-60 overflow-y-auto">
                  {pendingProfileData.objectives.map((objective: any, index: number) => (
                    <div key={index} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold text-gray-900">{objective.metricName}</span>
                        <Badge variant="secondary" className="text-xs">
                          {objective.targetValue} {objective.unit}
                        </Badge>
                      </div>
                      
                      <div className="space-y-1 text-xs">
                        <div className="text-gray-600">Type: {objective.metricType}</div>
                        <div className="text-gray-600">Interval: {objective.measurementInterval}</div>
                        {objective.direction && (
                          <div className="text-blue-600">Direction: {objective.direction}</div>
                        )}
                        {objective.sourceHint && (
                          <div className="text-green-600">Source: {objective.sourceHint}</div>
                        )}
                        {objective.justification && (
                          <div className="text-purple-600">Justification: {objective.justification}</div>
                        )}
                        {objective.confidence && (
                          <div className="text-orange-600">Confidence: {objective.confidence}</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          
          <DialogFooter className="flex justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancelProfile}
              disabled={isCreatingProfile}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleCreateProfile}
              disabled={isCreatingProfile}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {isCreatingProfile ? (
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Creating Profile...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <Zap className="h-4 w-4" />
                  <span>Create Profile</span>
                </div>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
} 