import { useState, useEffect } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NumberInput } from "@/components/ui/number-input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { resourceProfilesApi } from "@/api/resourceProfiles"
import { ArrowLeft, Save, Plus, Trash2, Database } from "lucide-react"
import NfTypeSelector from "../components/NfTypeSelector"

// Schema validation
const editResourceProfileSchema = z.object({
  name: z.string().min(1, "Name is required"),
  totalBandwidthMhz: z.number().min(0.001, "Total bandwidth must be greater than 0"),
  maxRanChannels: z.number().min(1, "Max RAN channels must be at least 1"),
  status: z.enum(["Draft", "Active", "Deactive", "Terminated"]),
  nfCapacities: z.array(z.object({
    nfType: z.string().min(1, "NF type is required"),
    maxInstances: z.number().min(1, "Max instances must be at least 1"),
  })).min(1, "At least one NF capacity is required"),
})

type EditResourceProfileData = z.infer<typeof editResourceProfileSchema>

interface NfCapacity {
  nfType: string
  maxInstances: number
}

export default function EditResourceProfilePage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [profileNotFound, setProfileNotFound] = useState(false)
  const [nfCapacities, setNfCapacities] = useState<NfCapacity[]>([])
  const [existingNames, setExistingNames] = useState<string[]>([])
  const [nameError, setNameError] = useState<string>("")
  const [originalName, setOriginalName] = useState<string>("")
  const [inputValues, setInputValues] = useState<{ [key: number]: string }>({})

  // Negative value warnings state
  const [negativeWarnings, setNegativeWarnings] = useState<{
    totalBandwidthMhz: boolean;
    maxRanChannels: boolean;
    maxInstances: { [key: number]: boolean };
  }>({
    totalBandwidthMhz: false,
    maxRanChannels: false,
    maxInstances: {},
  })

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<EditResourceProfileData>({
    resolver: zodResolver(editResourceProfileSchema),
    defaultValues: {
      name: "",
      totalBandwidthMhz: 100,
      maxRanChannels: 10,
      status: "Draft",
      nfCapacities: [],
    },
  })

  // Helper function to check negative values
  const checkNegativeValue = (fieldName: keyof typeof negativeWarnings, value: string, index?: number) => {
    const numValue = parseFloat(value);
    const isNegative = !isNaN(numValue) && numValue < 0;
    const isZero = !isNaN(numValue) && numValue === 0;
    const isInvalid = isNegative || isZero;
    
    if (fieldName === 'maxInstances' && index !== undefined) {
      setNegativeWarnings(prev => ({
        ...prev,
        maxInstances: {
          ...prev.maxInstances,
          [index]: isInvalid
        }
      }));
    } else {
      setNegativeWarnings(prev => ({
        ...prev,
        [fieldName]: isInvalid
      }));
    }
    
    return isInvalid;
  }

  // Helper function to check duplicate names
  const checkDuplicateName = (name: string) => {
    const normalizedName = name.toLowerCase().trim()
    
    // Don't check against the original name
    if (normalizedName === originalName.toLowerCase()) {
      setNameError("")
      return false
    }
    
    const isDuplicate = existingNames.includes(normalizedName)
    
    if (isDuplicate) {
      setNameError("A resource profile with this name already exists")
    } else {
      setNameError("")
    }
    
    return isDuplicate
  }

  useEffect(() => {
    if (id) {
      loadResourceProfile()
    }
  }, [id])

  // Load existing names on component mount
  useEffect(() => {
    const loadExistingNames = async () => {
      try {
        const profiles = await resourceProfilesApi.getAll()
        const names = profiles.map(profile => profile.name.toLowerCase())
        setExistingNames(names)
      } catch (error) {
        console.error("Error loading existing names:", error)
      }
    }
    loadExistingNames()
  }, [])

  const loadResourceProfile = async () => {
    try {
      setLoading(true)
      const data = await resourceProfilesApi.getById(id!)
      
      setValue("name", data.name)
      setOriginalName(data.name)
      setValue("totalBandwidthMhz", data.totalBandwidthMhz)
      setValue("maxRanChannels", data.maxRanChannels)
      setValue("status", data.status as "Draft" | "Active" | "Deactive" | "Terminated") // Type assertion for linter fix
      
      const capacities = data.nfCapacities.map(cap => ({
        nfType: cap.nfType,
        maxInstances: cap.maxInstances
      }))
      setNfCapacities(capacities)
      setValue("nfCapacities", capacities)
      
      // Initialize input values
      const initialInputValues: { [key: number]: string } = {}
      const initialMaxInstancesWarnings: { [key: number]: boolean } = {}
      capacities.forEach((cap, index) => {
        initialInputValues[index] = cap.maxInstances.toString()
        initialMaxInstancesWarnings[index] = false
      })
      setInputValues(initialInputValues)
      setNegativeWarnings(prev => ({
        ...prev,
        maxInstances: initialMaxInstancesWarnings
      }))
    } catch (error) {
      console.error("Error loading resource profile:", error)
      setProfileNotFound(true)
      toast({
        title: "Error",
        description: "Failed to load resource profile",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const addNfCapacity = () => {
    const newIndex = nfCapacities.length
    setNfCapacities([...nfCapacities, { nfType: "", maxInstances: 0 }])
    setInputValues(prev => ({ ...prev, [newIndex]: "" }))
    setNegativeWarnings(prev => ({
      ...prev,
      maxInstances: {
        ...prev.maxInstances,
        [newIndex]: false
      }
    }))
  }

  const removeNfCapacity = (index: number) => {
    if (nfCapacities.length > 1) {
      const newCapacities = nfCapacities.filter((_, i) => i !== index)
      setNfCapacities(newCapacities)
      setValue("nfCapacities", newCapacities)
      
      // Remove input value for deleted capacity
      const newInputValues = { ...inputValues }
      delete newInputValues[index]
      // Reindex remaining values
      const reindexedValues: { [key: number]: string } = {}
      Object.keys(newInputValues).forEach((key, newIndex) => {
        const oldIndex = parseInt(key)
        if (oldIndex < index) {
          reindexedValues[newIndex] = newInputValues[oldIndex]
        } else if (oldIndex > index) {
          reindexedValues[newIndex] = newInputValues[oldIndex]
        }
      })
      setInputValues(reindexedValues)
      
      // Remove negative warning for deleted capacity
      const newMaxInstancesWarnings = { ...negativeWarnings.maxInstances }
      delete newMaxInstancesWarnings[index]
      // Reindex remaining warnings
      const reindexedWarnings: { [key: number]: boolean } = {}
      Object.keys(newMaxInstancesWarnings).forEach((key, newIndex) => {
        const oldIndex = parseInt(key)
        if (oldIndex < index) {
          reindexedWarnings[newIndex] = newMaxInstancesWarnings[oldIndex]
        } else if (oldIndex > index) {
          reindexedWarnings[newIndex] = newMaxInstancesWarnings[oldIndex]
        }
      })
      setNegativeWarnings(prev => ({
        ...prev,
        maxInstances: reindexedWarnings
      }))
    }
  }

  const updateNfCapacity = (index: number, field: keyof NfCapacity, value: string | number) => {
    const newCapacities = [...nfCapacities]
    newCapacities[index] = { ...newCapacities[index], [field]: value }
    setNfCapacities(newCapacities)
    setValue("nfCapacities", newCapacities)
    
    // Update input value for maxInstances
    if (field === "maxInstances") {
      setInputValues(prev => ({ ...prev, [index]: value.toString() }))
    }
  }

  const onSubmit = async (data: EditResourceProfileData) => {
    try {
      setLoading(true)
      
      const profileData = {
        ...data,
        nfCapacities: nfCapacities.filter(cap => cap.nfType.trim() !== ""),
      }

      await resourceProfilesApi.update(id!, profileData)
      
      toast({
        title: "Success",
        description: "Resource profile updated successfully",
      })
      
      navigate("/resource-profiles")
    } catch (error: any) {
      console.error("Error updating resource profile:", error)
      
      // Check for duplicate name error
      if (error.response?.data?.includes("already exists")) {
        toast({
          title: "Error",
          description: "A resource profile with this name already exists. Please choose a different name.",
          variant: "destructive",
        })
      } else {
        toast({
          title: "Error",
          description: "Failed to update resource profile",
          variant: "destructive",
        })
      }
    } finally {
      setLoading(false)
    }
  }

  if (profileNotFound) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <h2 className="text-2xl font-bold text-gray-900">Profile Not Found</h2>
        <p className="text-gray-600">The resource profile you're looking for doesn't exist.</p>
        <Button onClick={() => navigate("/resource-profiles")}>
          Back to Resource Profiles
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button variant="ghost" onClick={() => navigate("/resource-profiles")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Edit Resource Profile</h1>
            <p className="text-gray-600">Update network resource profile settings</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Basic Information
              </CardTitle>
              <CardDescription>Core profile configuration</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="name">Profile Name *</Label>
                <Input
                  id="name"
                  {...register("name")}
                  placeholder="Enter profile name"
                  onChange={(e) => {
                    checkDuplicateName(e.target.value);
                  }}
                  className={`h-11 border-2 focus:border-green-500 ${
                    nameError 
                      ? "border-orange-300 bg-orange-50" 
                      : "border-gray-200"
                  }`}
                />
                {nameError && (
                  <p className="text-sm text-orange-600 flex items-center gap-1 mt-1">
                    <span className="w-2 h-2 bg-orange-400 rounded-full"></span>
                    {nameError}
                  </p>
                )}
                {errors.name && (
                  <p className="text-sm text-red-600 mt-1">{errors.name.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="status">Status</Label>
                <Select value={watch("status")} onValueChange={(value) => setValue("status", value as any)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Draft">Draft</SelectItem>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Deactive">Deactive</SelectItem>
                    <SelectItem value="Terminated">Terminated</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="totalBandwidthMhz">Total Bandwidth (MHz) *</Label>
                  <NumberInput
                    id="totalBandwidthMhz"
                    step={0.001}
                    value={watch("totalBandwidthMhz")}
                    onChange={(value) => {
                      setValue("totalBandwidthMhz", value || 0);
                      if (value !== undefined) {
                        checkNegativeValue("totalBandwidthMhz", value.toString());
                      }
                    }}
                    placeholder="100"
                    min={0}
                    className={`h-11 border-2 focus:border-green-500 ${
                      negativeWarnings.totalBandwidthMhz 
                        ? "border-orange-300 bg-orange-50" 
                        : "border-gray-200"
                    }`}
                  />
                  {negativeWarnings.totalBandwidthMhz && (
                    <p className="text-sm text-orange-600 flex items-center gap-1 mt-1">
                      <span className="w-2 h-2 bg-orange-400 rounded-full"></span>
                      Negative values are not allowed
                    </p>
                  )}
                  {errors.totalBandwidthMhz && (
                    <p className="text-sm text-red-600 mt-1">{errors.totalBandwidthMhz.message}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="maxRanChannels">Max RAN Channels *</Label>
                  <NumberInput
                    id="maxRanChannels"
                    value={watch("maxRanChannels")}
                    onChange={(value) => {
                      setValue("maxRanChannels", value || 0);
                      if (value !== undefined) {
                        checkNegativeValue("maxRanChannels", value.toString());
                      }
                    }}
                    placeholder="10"
                    min={0}
                    className={`h-11 border-2 focus:border-green-500 ${
                      negativeWarnings.maxRanChannels 
                        ? "border-orange-300 bg-orange-50" 
                        : "border-gray-200"
                    }`}
                  />
                  {negativeWarnings.maxRanChannels && (
                    <p className="text-sm text-orange-600 flex items-center gap-1 mt-1">
                      <span className="w-2 h-2 bg-orange-400 rounded-full"></span>
                      Negative values are not allowed
                    </p>
                  )}
                  {errors.maxRanChannels && (
                    <p className="text-sm text-red-600 mt-1">{errors.maxRanChannels.message}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* NF Capacities */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Network Function Capacities
              </CardTitle>
              <CardDescription>Configure NF instance limits</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {nfCapacities.map((capacity, index) => (
                <div key={index} className="flex items-center space-x-4 p-4 border rounded-lg">
                  <div className="flex-1">
                    <Label htmlFor={`nfType-${index}`}>NF Type</Label>
                    <NfTypeSelector
                      value={capacity.nfType}
                      onChange={(value) => updateNfCapacity(index, "nfType", value)}
                    />
                  </div>
                  <div className="flex-1">
                    <Label htmlFor={`maxInstances-${index}`}>Max Instances</Label>
                    <NumberInput
                      id={`maxInstances-${index}`}
                      value={inputValues[index] || ""}
                      onChange={(value) => {
                        const valueStr = value?.toString() || "";
                        setInputValues(prev => ({ ...prev, [index]: valueStr }));
                        if (value !== undefined) {
                          checkNegativeValue('maxInstances', value.toString(), index);
                          if (value >= 1) {
                            updateNfCapacity(index, "maxInstances", value);
                          }
                        }
                      }}
                      min={1}
                      step={1}
                      placeholder="Enter max instances (min: 1)"
                      className={`h-11 border-2 focus:border-purple-500 ${
                        negativeWarnings.maxInstances[index] 
                          ? "border-orange-300 bg-orange-50" 
                          : "border-gray-500"
                      }`}
                    />
                    {negativeWarnings.maxInstances[index] && (
                      <p className="text-sm text-orange-600 flex items-center gap-1 mt-1">
                        <span className="w-2 h-2 bg-orange-400 rounded-full"></span>
                        {parseFloat(inputValues[index] || "0") === 0 ? "0 is not allowed" : "Negative values are not allowed"}
                      </p>
                    )}
                  </div>
                  {nfCapacities.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeNfCapacity(index)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
              
              <Button
                type="button"
                variant="outline"
                onClick={addNfCapacity}
                className="w-full"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add NF Capacity
              </Button>

              {errors.nfCapacities && (
                <p className="text-sm text-red-600">{errors.nfCapacities.message}</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end space-x-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate("/resource-profiles")}
          >
            Cancel
          </Button>
          <Button 
            type="submit" 
            disabled={loading || 
              negativeWarnings.totalBandwidthMhz || 
              negativeWarnings.maxRanChannels || 
              Object.values(negativeWarnings.maxInstances).some(warning => warning) || 
              !!nameError ||
              nfCapacities.some(cap => cap.maxInstances === 0 || cap.nfType === "")
            }
          >
            <Save className="h-4 w-4 mr-2" />
            {loading ? "Updating..." : "Update Profile"}
          </Button>
        </div>
      </form>
    </div>
  )
} 