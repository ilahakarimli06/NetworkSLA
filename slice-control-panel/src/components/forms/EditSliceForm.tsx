"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { Label } from "../ui/label"
// import { Textarea } from "../ui/textarea" // Unused
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card"
import { Badge } from "../ui/badge"
import { Separator } from "../ui/separator"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog"
import { useToast } from "../../hooks/use-toast"
import { networkSlicesApi } from "../../api/networkSlices"
import { slaProfilesApi } from "../../api/slaProfiles"

import { Status, NetworkSliceDto, SlaProfileDto, UpdateNetworkSliceDto, PriorityLevel, IsolationLevel, TrafficProfile } from "../../types/api"
import { Save, X, Settings, Users, Zap, Shield, CheckCircle, AlertTriangle, Clock } from "lucide-react"

// Schema validation - Simplified without strict validation rules
const editSliceSchema = z.object({
  name: z.string().min(1, "Name is required"),
  sliceServiceType: z.number().min(0).max(255),
  sliceDifferentiator: z.string().regex(/^[0-9A-Fa-f]{1,6}$/, "Must be 1-6 hex characters"),
  status: z.nativeEnum(Status),
  slaProfileId: z.string().optional(),
  bandwidthMhz: z.number({
    invalid_type_error: "Bandwidth must be a valid number"
  }).min(0.0001, "Bandwidth must be greater than 0").optional(),
  gbrKbps: z.number({
    invalid_type_error: "GBR must be a valid number"
  }).min(0.0001, "GBR must be greater than 0").optional(),
  mbrKbps: z.number({
    invalid_type_error: "MBR must be a valid number"
  }).min(0.0001, "MBR must be greater than 0").optional(),
  latencyRequirementMs: z.number({
    invalid_type_error: "Latency requirement must be a valid number"
  }).min(0.0001, "Latency requirement must be greater than 0").optional(),
  reliability: z.number({
    invalid_type_error: "Reliability must be a valid number"
  }).min(0.0001, "Reliability must be greater than 0").max(99.999999, "Reliability must be less than 100%").optional(),
  packetLossRate: z.number({
    invalid_type_error: "Packet loss rate must be a valid number"
  }).min(0.0001, "Packet loss rate must be greater than 0").max(100, "Packet loss rate cannot exceed 100%").optional(),
  priority: z.nativeEnum(PriorityLevel).optional(),
  isolation: z.nativeEnum(IsolationLevel).optional(),
  coverageAreas: z.array(z.string()).optional().refine((areas) => {
    if (!areas || areas.length === 0) return true; // Allow empty but we'll show warning separately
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
  }),
  trafficProfile: z.nativeEnum(TrafficProfile).optional(),
  userCount: z.number({
    invalid_type_error: "User count must be a valid number"
  }).min(1).max(1000000).optional(),
  applicationType: z.string().optional(),
})

type EditSliceFormData = z.infer<typeof editSliceSchema>

interface EditSliceFormProps {
  slice: NetworkSliceDto
  slaProfile: SlaProfileDto | null
  onSave: (data: UpdateNetworkSliceDto) => Promise<void>
  onCancel: () => void
  loading: boolean
}

export default function EditSliceForm({ slice, onSave, onCancel, loading }: EditSliceFormProps) {
  // Validate required props
  if (!slice) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Invalid Slice Data</h3>
          <p className="text-gray-600">Slice data is required to edit.</p>
        </div>
      </div>
    )
  }
  const { toast } = useToast()
  const [slaProfiles, setSlaProfiles] = useState<SlaProfileDto[]>([])
  const [showRequiredProfilesWarning, setShowRequiredProfilesWarning] = useState(false)
  const [, setPendingStatusChange] = useState<Status | null>(null)
  
  // Coverage areas state
  const [selectedCities, setSelectedCities] = useState<string[]>(slice.coverageAreas || [])
  const [turkishCities, setTurkishCities] = useState<string[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [dropdownOpen, setDropdownOpen] = useState(false)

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

  // GBR/MBR limit validation state
  const [gbrMbrLimits, setGbrMbrLimits] = useState<{
    isValid: boolean;
    errors: string[];
    warnings: string[];
    limits?: {
      maxTotalGbr: number;
      maxTotalMbr: number;
      maxGbrPerUser: number;
      maxMbrPerUser: number;
    };
  } | null>(null)
  const [gbrMbrValidationLoading] = useState(false)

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

  // Function to recalculate packet loss rate when reliability changes
  const recalculatePacketLossRate = async (reliability: number) => {
    try {
      const sliceName = watch("name")
      const sliceServiceType = watch("sliceServiceType")
      
      if (!sliceName || !sliceServiceType) {
        return
      }

      // Try to get application type from the slice name
      const applicationType = sliceName.toLowerCase().includes('video') ? 'hd_video' :
                             sliceName.toLowerCase().includes('gaming') ? 'cloud_gaming' :
                             sliceName.toLowerCase().includes('iot') ? 'iot_monitoring' :
                             'generic'

      const result = await networkSlicesApi.recalculatePacketLossRate(
        applicationType,
        sliceServiceType,
        reliability
      )

      // Update packet loss rate in the form
      setValue("packetLossRate", result.packetLossRate)
      
      toast({
        title: "Packet Loss Rate Updated",
        description: `Recalculated to ${result.packetLossRate}% based on ${reliability}% reliability`,
        variant: "default",
      })
    } catch (error) {
      console.error("Error recalculating packet loss rate:", error)
      toast({
        title: "Error",
        description: "Failed to recalculate packet loss rate",
        variant: "destructive",
      })
    }
  }

  // GBR/MBR limit validation function - Disabled
  const validateGbrMbrLimits = async () => {
    // Validation disabled - no API calls
    setGbrMbrLimits(null);
  }

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<EditSliceFormData & { coverageAreas: string[] }>({
    resolver: zodResolver(editSliceSchema),
    mode: "onChange", // Real-time validation to clear errors when fixed
         defaultValues: {
       name: slice.name || "",
       sliceServiceType: slice.sliceServiceType || 1,
       sliceDifferentiator: slice.sliceDifferentiator || "",
       status: slice.status || Status.Draft,
       slaProfileId: slice.slaProfileId || "none",

       bandwidthMhz: slice.bandwidthMhz || undefined,
       gbrKbps: slice.gbrKbps || undefined,
       mbrKbps: slice.mbrKbps || undefined,
       latencyRequirementMs: slice.latencyRequirementMs || undefined,
       reliability: slice.reliability || undefined,
       packetLossRate: slice.packetLossRate || undefined,
       priority: slice.priority || undefined,
       isolation: slice.isolation || undefined,
       coverageAreas: slice.coverageAreas || [],
       trafficProfile: slice.trafficProfile || undefined,
       userCount: slice.userCount || undefined,
       applicationType: slice.applicationType || undefined,
     },
  })

  useEffect(() => {
    loadSlaProfiles()
    fetchCities()
  }, [])

  // Validate GBR/MBR limits when sliceServiceType or GBR/MBR values change
  useEffect(() => {
    // Always validate when values change, since we determine application type from slice name
    validateGbrMbrLimits();
  }, [slice.name, watch("sliceServiceType"), watch("gbrKbps"), watch("mbrKbps")])

  const loadSlaProfiles = async () => {
    try {
      const profiles = await slaProfilesApi.getAll()
      setSlaProfiles(profiles)
    } catch (error) {
      console.error("Error loading SLA profiles:", error)
    }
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
    const newSelection = checked
      ? [...selectedCities, city]
      : selectedCities.filter((c) => c !== city)
    setSelectedCities(newSelection)
    setValue("coverageAreas", newSelection)
  }

  const checkRequiredProfilesForActiveStatus = (data: EditSliceFormData) => {
    // Check if status is changing from Draft to Active
    const isStatusChangingToActive = data.status === Status.Active && slice.status === Status.Draft
    
    if (isStatusChangingToActive) {
      // Check if SLA profile is assigned
      const hasSlaProfile = data.slaProfileId && data.slaProfileId !== "" && data.slaProfileId !== "none"
      
      if (!hasSlaProfile) {
        return { isValid: false, missingProfiles: [] }
      }
    }
    
    return { isValid: true, missingProfiles: [] }
  }

  const handleStatusChange = (newStatus: Status) => {
    const currentData = watch()
    const updatedData = { ...currentData, status: newStatus }
    
    const validation = checkRequiredProfilesForActiveStatus(updatedData)
    if (!validation.isValid) {
      setPendingStatusChange(newStatus)
      setShowRequiredProfilesWarning(true)
      return
    }
    
    setValue("status", newStatus)
  }

  // Removed unused confirmStatusChange function

  const cancelStatusChange = () => {
    setShowRequiredProfilesWarning(false)
    setPendingStatusChange(null)
  }

  const onSubmit = async (data: EditSliceFormData & { coverageAreas: string[] }) => {
    try {
      // Validate GBR/MBR limits before submission
      if (gbrMbrLimits && !gbrMbrLimits.isValid && gbrMbrLimits.errors.length > 0) {
        toast({
          title: "Validation Error",
          description: gbrMbrLimits.errors.join(", "),
          variant: "destructive",
        })
        return
      }

      // Check required profiles for Active status
      const validation = checkRequiredProfilesForActiveStatus(data)
      if (!validation.isValid) {
        toast({
          title: "Required Profile Missing",
          description: "SLA Profile must be assigned before activating the slice.",
          variant: "destructive",
        })
        return
      }

             // Ensure all required fields are present and handle null values properly
       const safeData = {
         ...data,
         name: data.name || "",
         sliceServiceType: data.sliceServiceType || 1,
         sliceDifferentiator: data.sliceDifferentiator || "",
         status: data.status || Status.Draft,
         // Convert empty string to undefined for GUID fields
         slaProfileId: data.slaProfileId === "" ? undefined : data.slaProfileId,
         // Handle numeric fields - convert null/undefined to undefined
         bandwidthMhz: data.bandwidthMhz ?? undefined,
         gbrKbps: data.gbrKbps ?? undefined,
         mbrKbps: data.mbrKbps ?? undefined,
         latencyRequirementMs: data.latencyRequirementMs ?? undefined,
         reliability: data.reliability ?? undefined,
         packetLossRate: data.packetLossRate ?? undefined,
         userCount: data.userCount ?? undefined,
         applicationType: data.applicationType ?? undefined,
         coverageAreas: selectedCities,
       }
       
       // Remove null and undefined values to avoid backend parsing issues
       Object.keys(safeData).forEach(key => {
         if (safeData[key as keyof typeof safeData] === undefined || safeData[key as keyof typeof safeData] === null) {
           delete safeData[key as keyof typeof safeData];
         }
       });
      
             console.log('🔍 DEBUG: EditSliceForm onSubmit - Original data:', data)
       console.log('🔍 DEBUG: EditSliceForm onSubmit - Safe data:', safeData)
       console.log('🔍 DEBUG: EditSliceForm onSubmit - Cleaned data keys:', Object.keys(safeData))
       console.log('🔍 DEBUG: EditSliceForm onSubmit - Numeric fields:', {
         bandwidthMhz: safeData.bandwidthMhz,
         gbrKbps: safeData.gbrKbps,
         mbrKbps: safeData.mbrKbps,
         latencyRequirementMs: safeData.latencyRequirementMs,
         reliability: safeData.reliability,
         packetLossRate: safeData.packetLossRate,
         userCount: safeData.userCount,
         applicationType: safeData.applicationType
       })
      
      await onSave(safeData)
    } catch (error) {
      console.error("Error saving slice:", error)
    }
  }

  const getStatusIcon = (status: Status) => {
    switch (status) {
      case Status.Active:
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case Status.Deactive:
        return <AlertTriangle className="h-4 w-4 text-red-600" />
      case Status.Draft:
        return <Clock className="h-4 w-4 text-yellow-600" />
      default:
        return <Clock className="h-4 w-4 text-gray-600" />
    }
  }

  const getSliceServiceTypeIcon = (sst: number) => {
    switch (sst) {
      case 1: // eMBB
        return <Users className="h-4 w-4" />
      case 2: // URLLC
        return <Zap className="h-4 w-4" />
      case 3: // mMTC
        return <Shield className="h-4 w-4" />
      default:
        return <Settings className="h-4 w-4" />
    }
  }

  const getSliceServiceTypeName = (sst: number) => {
    switch (sst) {
      case 1:
        return "eMBB"
      case 2:
        return "URLLC"
      case 3:
        return "mMTC"
      default:
        return "Unknown"
    }
  }

  const currentSlaProfileId = watch("slaProfileId") || "none"

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          {getSliceServiceTypeIcon(slice.sliceServiceType)}
          <h2 className="text-xl font-semibold">Edit Network Slice</h2>
        </div>
        <div className="flex items-center space-x-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
          <Button 
            type="submit" 
            disabled={
              loading || 
              Object.values(negativeWarnings).some(warning => warning) ||
              Object.keys(errors).length > 0 ||
              (!selectedCities || selectedCities.length === 0) ||
              (!watch("slaProfileId") || watch("slaProfileId") === "none" || watch("slaProfileId") === "")
            }
          >
            <Save className="h-4 w-4 mr-2" />
            {loading ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>

      {/* Validation Summary */}
      {Object.keys(errors).length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center mb-2">
            <AlertTriangle className="h-5 w-5 text-red-600 mr-2" />
            <h3 className="text-sm font-medium text-red-800">Please fix the following errors:</h3>
          </div>
          <ul className="text-sm text-red-700 space-y-1">
            {Object.entries(errors).map(([field, error]) => (
              <li key={field} className="flex items-center">
                <span className="w-2 h-2 bg-red-400 rounded-full mr-2"></span>
                <span className="font-medium capitalize">{field.replace(/([A-Z])/g, ' $1').toLowerCase()}:</span>
                <span className="ml-1">{error?.message}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Form */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
              <CardDescription>Core slice configuration</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Slice Name *</Label>
                  <Input
                    id="name"
                    {...register("name")}
                    placeholder="Enter slice name"
                  />
                  {errors.name && (
                    <p className="text-sm text-red-600 mt-1">{errors.name.message}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="sliceDifferentiator">Slice Differentiator *</Label>
                  <Input
                    id="sliceDifferentiator"
                    {...register("sliceDifferentiator")}
                    placeholder="e.g., 1A2B3C"
                  />
                  {errors.sliceDifferentiator && (
                    <p className="text-sm text-red-600 mt-1">{errors.sliceDifferentiator.message}</p>
                  )}
                </div>
              </div>



                             <div className="grid grid-cols-2 gap-4">
                 <div>
                   <Label htmlFor="sliceServiceType">Slice Service Type</Label>
                   <Select
                     value={watch("sliceServiceType")?.toString() || "1"}
                     onValueChange={(value) => setValue("sliceServiceType", parseInt(value))}
                   >
                     <SelectTrigger>
                       <SelectValue placeholder="Select service type" />
                     </SelectTrigger>
                     <SelectContent>
                       <SelectItem value="1">eMBB (Enhanced Mobile Broadband)</SelectItem>
                       <SelectItem value="2">URLLC (Ultra-Reliable Low Latency)</SelectItem>
                       <SelectItem value="3">mMTC (Massive Machine Type Communication)</SelectItem>
                     </SelectContent>
                   </Select>
                 </div>
                 <div>
                   <Label htmlFor="status">Status</Label>
                   <Select
                     value={watch("status") || Status.Draft}
                     onValueChange={(value) => handleStatusChange(value as Status)}
                   >
                     <SelectTrigger>
                       <SelectValue placeholder="Select status" />
                     </SelectTrigger>
                     <SelectContent>
                       <SelectItem value={Status.Draft}>Draft</SelectItem>
                       <SelectItem value={Status.Active}>Active</SelectItem>
                       <SelectItem value={Status.Deactive}>Deactive</SelectItem>
                     </SelectContent>
                   </Select>
                 </div>
               </div>

               <div className="grid grid-cols-2 gap-4">
                 <div>
                   <Label htmlFor="userCount">User Count</Label>
                   <Input
                     id="userCount"
                     type="number"
                     {...register("userCount", { valueAsNumber: true })}
                     placeholder="e.g., 1000"
                     min="1"
                     max="1000000"
                     className={errors.userCount ? "border-red-500" : ""}
                   />
                   {errors.userCount && (
                     <p className="text-sm text-red-600 mt-1">{errors.userCount.message}</p>
                   )}
                   <p className="text-xs text-gray-500 mt-1">Number of users for this slice (1 - 1,000,000)</p>
                 </div>
                 <div>
                   <Label htmlFor="applicationType">Application Type</Label>
                   <Select
                     value={watch("applicationType") || ""}
                     onValueChange={(value) => setValue("applicationType", value)}
                   >
                     <SelectTrigger>
                       <SelectValue placeholder="Select application type" />
                     </SelectTrigger>
                     <SelectContent>
                       <SelectItem value="hd_video">HD Video Streaming</SelectItem>
                       <SelectItem value="cloud_gaming">Cloud Gaming</SelectItem>
                       <SelectItem value="iot_monitoring">IoT Monitoring</SelectItem>
                       <SelectItem value="remote_surgery">Remote Surgery</SelectItem>
                       <SelectItem value="smart_metering">Smart Metering</SelectItem>
                       <SelectItem value="generic">Generic</SelectItem>
                     </SelectContent>
                   </Select>
                   <p className="text-xs text-gray-500 mt-1">Application type for NF instance selection</p>
                 </div>
               </div>
            </CardContent>
          </Card>

          {/* Performance Parameters */}
          <Card>
            <CardHeader>
              <CardTitle>Performance Parameters</CardTitle>
              <CardDescription>Network performance requirements</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {gbrMbrValidationLoading && (
                  <div className="col-span-2 flex items-center justify-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="flex items-center space-x-2 text-blue-600">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                      <span className="text-sm">Validating GBR/MBR limits...</span>
                    </div>
                  </div>
                )}
                <div>
                  <Label htmlFor="bandwidthMhz">Bandwidth (MHz)</Label>
                                     <Input
                     id="bandwidthMhz"
                     type="number"
                     {...register("bandwidthMhz", { valueAsNumber: true })}
                     placeholder="e.g., 100"
                     step="0.0001"
                     onChange={(e) => {
                       checkNegativeValue("bandwidthMhz", e.target.value);
                       // Manually trigger validation to clear NaN errors
                       const value = parseFloat(e.target.value);
                       if (!isNaN(value)) {
                         setValue("bandwidthMhz", value, { shouldValidate: true });
                       } else if (e.target.value === "") {
                         setValue("bandwidthMhz", undefined, { shouldValidate: true });
                       }
                     }}
                     className={`h-11 border-2 focus:border-purple-500 ${
                       negativeWarnings.bandwidthMhz 
                         ? "border-orange-300 bg-orange-50" 
                         : errors.bandwidthMhz
                         ? "border-red-500 bg-red-50"
                         : "border-gray-200"
                     }`}
                   />
                  {errors.bandwidthMhz && (
                    <p className="text-sm text-red-600 mt-1">{errors.bandwidthMhz.message}</p>
                  )}
                  {negativeWarnings.bandwidthMhz && (
                    <p className="text-sm text-orange-600 flex items-center gap-1 mt-1">
                      <span className="w-2 h-2 bg-orange-400 rounded-full"></span>
                      Negative values are not allowed
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="latencyRequirementMs">Latency Requirement (ms)</Label>
                                     <Input
                     id="latencyRequirementMs"
                     type="number"
                     step="0.0001"
                     {...register("latencyRequirementMs", { valueAsNumber: true })}
                     placeholder="e.g., 10"
                     onChange={(e) => {
                       checkNegativeValue("latencyRequirementMs", e.target.value);
                       // Manually trigger validation to clear NaN errors
                       const value = parseFloat(e.target.value);
                       if (!isNaN(value)) {
                         setValue("latencyRequirementMs", value, { shouldValidate: true });
                       } else if (e.target.value === "") {
                         setValue("latencyRequirementMs", undefined, { shouldValidate: true });
                       }
                     }}
                     className={`h-11 border-2 focus:border-purple-500 ${
                       negativeWarnings.latencyRequirementMs 
                         ? "border-orange-300 bg-orange-50" 
                         : errors.latencyRequirementMs
                         ? "border-red-500 bg-red-50"
                         : "border-gray-200"
                     }`}
                   />
                  {errors.latencyRequirementMs && (
                    <p className="text-sm text-red-600 mt-1">{errors.latencyRequirementMs.message}</p>
                  )}
                  {negativeWarnings.latencyRequirementMs && (
                    <p className="text-sm text-orange-600 flex items-center gap-1 mt-1">
                      <span className="w-2 h-2 bg-orange-400 rounded-full"></span>
                      Negative values are not allowed
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="gbrKbps">Guaranteed Bit Rate (Kbps)</Label>
                                     <Input
                     id="gbrKbps"
                     type="number"
                     {...register("gbrKbps", { valueAsNumber: true })}
                     placeholder="e.g., 1000"
                     step="0.0001"
                     onChange={(e) => {
                       checkNegativeValue("gbrKbps", e.target.value);
                       // Manually trigger validation to clear NaN errors
                       const value = parseFloat(e.target.value);
                       if (!isNaN(value)) {
                         setValue("gbrKbps", value, { shouldValidate: true });
                       } else if (e.target.value === "") {
                         setValue("gbrKbps", undefined, { shouldValidate: true });
                       }
                     }}
                     className={`h-11 border-2 focus:border-purple-500 ${
                       negativeWarnings.gbrKbps 
                         ? "border-orange-300 bg-orange-50" 
                         : gbrMbrLimits && !gbrMbrLimits.isValid && gbrMbrLimits.errors.some(e => e.includes("GBR"))
                           ? "border-red-500 bg-red-50" 
                           : errors.gbrKbps
                           ? "border-red-500 bg-red-50"
                           : "border-gray-200"
                     }`}
                   />
                  {errors.gbrKbps && (
                    <p className="text-sm text-red-600 mt-1">{errors.gbrKbps.message}</p>
                  )}
                  {negativeWarnings.gbrKbps && (
                    <p className="text-sm text-orange-600 flex items-center gap-1 mt-1">
                      <span className="w-2 h-2 bg-orange-400 rounded-full"></span>
                      Negative values are not allowed
                    </p>
                  )}
                  {gbrMbrLimits && !gbrMbrLimits.isValid && gbrMbrLimits.errors.some(e => e.includes("GBR")) && (
                    <p className="text-sm text-red-600 flex items-center gap-1 mt-1">
                      <span className="w-2 h-2 bg-red-400 rounded-full"></span>
                      {gbrMbrLimits.errors.find(e => e.includes("GBR"))}
                    </p>
                  )}
                  {gbrMbrLimits?.limits && (
                    <p className="text-xs text-gray-500 mt-1">
                      Max: {gbrMbrLimits.limits.maxTotalGbr.toLocaleString()} Kbps ({gbrMbrLimits.limits.maxGbrPerUser.toLocaleString()} Kbps/user)
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="mbrKbps">Maximum Bit Rate (Kbps)</Label>
                                     <Input
                     id="mbrKbps"
                     type="number"
                     {...register("mbrKbps", { valueAsNumber: true })}
                     placeholder="e.g., 5000"
                     step="0.0001"
                     onChange={(e) => {
                       checkNegativeValue("mbrKbps", e.target.value);
                       // Manually trigger validation to clear NaN errors
                       const value = parseFloat(e.target.value);
                       if (!isNaN(value)) {
                         setValue("mbrKbps", value, { shouldValidate: true });
                       } else if (e.target.value === "") {
                         setValue("mbrKbps", undefined, { shouldValidate: true });
                       }
                     }}
                     className={`h-11 border-2 focus:border-purple-500 ${
                       negativeWarnings.mbrKbps 
                         ? "border-orange-300 bg-orange-50" 
                         : gbrMbrLimits && !gbrMbrLimits.isValid && gbrMbrLimits.errors.some(e => e.includes("MBR"))
                           ? "border-red-500 bg-red-50" 
                           : errors.mbrKbps
                           ? "border-red-500 bg-red-50"
                           : "border-gray-200"
                     }`}
                   />
                  {errors.mbrKbps && (
                    <p className="text-sm text-red-600 mt-1">{errors.mbrKbps.message}</p>
                  )}
                  {negativeWarnings.mbrKbps && (
                    <p className="text-sm text-orange-600 flex items-center gap-1 mt-1">
                      <span className="w-2 h-2 bg-orange-400 rounded-full"></span>
                      Negative values are not allowed
                    </p>
                  )}
                  {gbrMbrLimits && !gbrMbrLimits.isValid && gbrMbrLimits.errors.some(e => e.includes("MBR")) && (
                    <p className="text-sm text-red-600 flex items-center gap-1 mt-1">
                      <span className="w-2 h-2 bg-red-400 rounded-full"></span>
                      {gbrMbrLimits.errors.find(e => e.includes("MBR"))}
                    </p>
                  )}
                  {gbrMbrLimits?.limits && (
                    <p className="text-xs text-gray-500 mt-1">
                      Max: {gbrMbrLimits.limits.maxTotalMbr.toLocaleString()} Kbps ({gbrMbrLimits.limits.maxMbrPerUser.toLocaleString()} Kbps/user)
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="reliability">Reliability (%)</Label>
                                     <Input
                     id="reliability"
                     type="number"
                     step="0.0001"
                     {...register("reliability", { valueAsNumber: true })}
                     placeholder="e.g., 99.9"
                     onChange={async (e) => {
                       checkNegativeValue("reliability", e.target.value);
                       // Manually trigger validation to clear NaN errors
                       const value = parseFloat(e.target.value);
                       if (!isNaN(value)) {
                         setValue("reliability", value, { shouldValidate: true });
                         if (value >= 0 && value < 100) {
                           // Add a small delay to avoid too many API calls
                           setTimeout(() => {
                             recalculatePacketLossRate(value);
                           }, 500);
                         }
                       } else if (e.target.value === "") {
                         setValue("reliability", undefined, { shouldValidate: true });
                       }
                     }}
                     className={`h-11 border-2 focus:border-purple-500 ${
                       negativeWarnings.reliability 
                         ? "border-orange-300 bg-orange-50" 
                         : errors.reliability
                         ? "border-red-500 bg-red-50"
                         : "border-gray-200"
                     }`}
                   />
                  {errors.reliability && (
                    <p className="text-sm text-red-600 mt-1">{errors.reliability.message}</p>
                  )}
                  {negativeWarnings.reliability && (
                    <p className="text-sm text-orange-600 flex items-center gap-1 mt-1">
                      <span className="w-2 h-2 bg-orange-400 rounded-full"></span>
                      Negative values are not allowed
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="packetLossRate">Packet Loss Rate (%)</Label>
                                     <Input
                     id="packetLossRate"
                     type="number"
                     step="0.0001"
                     {...register("packetLossRate", { valueAsNumber: true })}
                     placeholder="e.g., 0.001"
                     onChange={(e) => {
                       checkNegativeValue("packetLossRate", e.target.value);
                       // Manually trigger validation to clear NaN errors
                       const value = parseFloat(e.target.value);
                       if (!isNaN(value)) {
                         setValue("packetLossRate", value, { shouldValidate: true });
                       } else if (e.target.value === "") {
                         setValue("packetLossRate", undefined, { shouldValidate: true });
                       }
                     }}
                     className={`h-11 border-2 focus:border-purple-500 ${
                       negativeWarnings.packetLossRate 
                         ? "border-orange-300 bg-orange-50" 
                         : errors.packetLossRate
                         ? "border-red-500 bg-red-50"
                         : "border-gray-200"
                     }`}
                   />
                  {errors.packetLossRate && (
                    <p className="text-sm text-red-600 mt-1">{errors.packetLossRate.message}</p>
                  )}
                  {negativeWarnings.packetLossRate && (
                    <p className="text-sm text-orange-600 flex items-center gap-1 mt-1">
                      <span className="w-2 h-2 bg-orange-400 rounded-full"></span>
                      Negative values are not allowed
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Advanced Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Advanced Settings</CardTitle>
              <CardDescription>Additional configuration options</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="priority">Priority Level</Label>
                  <Select
                    value={watch("priority")}
                    onValueChange={(value) => setValue("priority", value as any)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Level1">Level 1 (Critical)</SelectItem>
                      <SelectItem value="Level2">Level 2 (High)</SelectItem>
                      <SelectItem value="Level3">Level 3 (Normal)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="isolation">Isolation Type</Label>
                  <Select
                    value={watch("isolation")}
                    onValueChange={(value) => setValue("isolation", value as any)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select isolation" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Hard">Hard Isolation</SelectItem>
                      <SelectItem value="Soft">Soft Isolation</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Profile Assignment */}
          <Card>
            <CardHeader>
              <CardTitle>Profile Assignment</CardTitle>
              <CardDescription>Assign SLA profile</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="slaProfileId">SLA Profile</Label>
                <Select
                  value={currentSlaProfileId || "none"}
                  onValueChange={(value) => setValue("slaProfileId", value === "none" ? "" : value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select SLA profile" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No SLA Profile</SelectItem>
                    {slaProfiles
                      .filter(profile => profile.status === 'ACTIVE')
                      .map((profile) => (
                      <SelectItem key={profile.id} value={profile.id}>
                        <div className="flex items-center space-x-2">
                          <span>{profile.name}</span>
                          <Badge variant="outline" className="text-xs">
                            {profile.status}
                          </Badge>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                {/* SLA Profile Warning */}
                {(!currentSlaProfileId || currentSlaProfileId === "none" || currentSlaProfileId === "") && (
                  <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <div className="flex items-center">
                      <AlertTriangle className="h-4 w-4 text-yellow-600 mr-2" />
                      <div className="text-sm">
                        <p className="text-yellow-800 font-medium">No SLA profile selected</p>
                        <p className="text-yellow-700">Please select an SLA profile to define service level requirements.</p>
                      </div>
                    </div>
                  </div>
                )}
                
                {currentSlaProfileId && currentSlaProfileId !== "none" && (
                  <div className="mt-2 p-2 bg-gray-50 rounded-md">
                    <p className="text-sm text-gray-600">
                      Selected: {slaProfiles.find(p => p.id === currentSlaProfileId)?.name}
                    </p>
                  </div>
                )}
              </div>


            </CardContent>
          </Card>

          {/* Coverage Areas */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span>Coverage Areas</span>
              </CardTitle>
              <CardDescription>
                Select the cities where this network slice will be active
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Search and Dropdown */}
                <div className="relative">
                  <Label htmlFor="coverage-search" className="block text-sm font-medium text-gray-700 mb-2">
                    Select Cities
                  </Label>
                  
                  {/* Search Input with Dropdown */}
                  <div className="relative">
                    <input
                      id="coverage-search"
                      type="text"
                      placeholder="Search cities..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      onFocus={() => setDropdownOpen(true)}
                      onBlur={(e) => {
                        // Only close if not clicking inside dropdown
                        if (!e.relatedTarget?.closest('[role="listbox"]')) {
                          setTimeout(() => setDropdownOpen(false), 150)
                        }
                      }}
                      className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                    
                    {/* Dropdown Arrow */}
                    <svg 
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none"
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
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
                        )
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
                  
                  {/* Coverage Areas Warning */}
                  {(!selectedCities || selectedCities.length === 0) && !errors.coverageAreas && (
                    <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <div className="flex items-center">
                        <AlertTriangle className="h-4 w-4 text-yellow-600 mr-2" />
                        <div className="text-sm">
                          <p className="text-yellow-800 font-medium">No coverage areas selected</p>
                          <p className="text-yellow-700">Please select at least one city where this slice will be active.</p>
                        </div>
                      </div>
                    </div>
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
                          className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800 border border-blue-300"
                        >
                          {city}
                          <button
                            type="button"
                            onClick={() => handleCityChange(city, false)}
                            className="ml-2 text-blue-600 hover:text-blue-800 focus:outline-none"
                          >
                            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                            </svg>
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Current Configuration Summary */}
          <Card>
            <CardHeader>
              <CardTitle>Current Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label className="text-sm font-medium text-gray-700">Service Type</Label>
                <div className="flex items-center space-x-2 mt-1">
                  {getSliceServiceTypeIcon(watch("sliceServiceType") || 1)}
                  <span className="text-sm">{getSliceServiceTypeName(watch("sliceServiceType") || 1)}</span>
                </div>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-700">Status</Label>
                <div className="flex items-center space-x-2 mt-1">
                  {getStatusIcon((watch("status") as Status) || Status.Draft)}
                  <span className="text-sm">{watch("status") || Status.Draft}</span>
                </div>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-700">SLA Profile</Label>
                <p className="text-sm text-gray-600 mt-1">
                  {currentSlaProfileId && currentSlaProfileId !== "none"
                    ? slaProfiles.find(p => p.id === currentSlaProfileId)?.name 
                    : "Not assigned"}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Required Profiles Warning Dialog */}
      <Dialog open={showRequiredProfilesWarning} onOpenChange={setShowRequiredProfilesWarning}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-500" />
              Required Profiles Missing
            </DialogTitle>
            <DialogDescription>
              To activate this slice, you must assign an SLA Profile. 
              Active slices require both profile information to function properly.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-gray-600">
              Please select an SLA Profile before changing the status to Active.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={cancelStatusChange}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  )
} 