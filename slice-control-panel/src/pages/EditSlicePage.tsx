"use client"

import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { Button } from "../components/ui/button"

import { useToast } from "../hooks/use-toast"
import { networkSlicesApi } from "../api/networkSlices"
import { slaProfilesApi } from "../api/slaProfiles"
import { Status, NetworkSliceDto, SlaProfileDto, PriorityLevel, IsolationLevel, TrafficProfile } from "../types/api"
import { ArrowLeft, AlertTriangle } from "lucide-react"
import EditSliceForm from "../components/forms/EditSliceForm"
import { useLanguage } from "@/contexts/LanguageContext"


export default function EditSlicePage() {
  const { t } = useLanguage()
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { toast } = useToast()
  
  const [slice, setSlice] = useState<NetworkSliceDto | null>(null)
  const [slaProfile, setSlaProfile] = useState<SlaProfileDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (id) {
      loadSliceData()
    }
  }, [id])

  const loadSliceData = async () => {
    try {
      setLoading(true)
      setError(null)

      // Load slice data
      const sliceData = await networkSlicesApi.getById(id!)
      
      // Ensure all required fields are present
      const safeSliceData = {
        ...sliceData,
        name: sliceData.name || "",
        sliceServiceType: sliceData.sliceServiceType || 1,
        sliceDifferentiator: sliceData.sliceDifferentiator || "",
        status: sliceData.status || Status.Draft,
        slaProfileId: sliceData.slaProfileId || "none",
        resourceProfileId: sliceData.resourceProfileId || "none",
        bandwidthMhz: sliceData.bandwidthMhz || 0,
        gbrKbps: sliceData.gbrKbps || 0,
        mbrKbps: sliceData.mbrKbps || 0,
        latencyRequirementMs: sliceData.latencyRequirementMs || 0,
        reliability: sliceData.reliability || 0,
        packetLossRate: sliceData.packetLossRate || 0,
        priority: sliceData.priority || PriorityLevel.Level1,
        isolation: sliceData.isolation || IsolationLevel.Soft,
        trafficProfile: sliceData.trafficProfile || TrafficProfile.eMBB,
        createdAt: sliceData.createdAt || new Date().toISOString(),
        updatedAt: sliceData.updatedAt || new Date().toISOString(),
      }
      
      setSlice(safeSliceData)

      // Load SLA profile if assigned
      if (safeSliceData.slaProfileId && safeSliceData.slaProfileId !== "none") {
        try {
          const profileData = await slaProfilesApi.getById(safeSliceData.slaProfileId)
          setSlaProfile(profileData)
        } catch (error) {
          console.warn("Could not load SLA profile:", error)
        }
      }
    } catch (error) {
      console.error("Error loading slice data:", error)
      setError("Failed to load slice data")
      toast({
        title: t('toast.error'),
        description: t('slices.load.error'),
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async (updatedData: any) => {
    try {
      setLoading(true)
      
      const updatedSlice = await networkSlicesApi.update(id!, updatedData)
      setSlice(updatedSlice)
      
      toast({
        title: t('toast.success'),
        description: t('slices.update.success'),
      })
      
      navigate("/slices")
    } catch (error) {
      console.error("Error updating slice:", error)
      toast({
        title: t('toast.error'),
        description: t('slices.update.error'),
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    navigate("/slices")
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading slice data...</p>
        </div>
      </div>
    )
  }

  if (error || !slice) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Slice</h3>
          <p className="text-gray-600 mb-4">{error || "Slice not found"}</p>
          <Button onClick={() => navigate("/slices")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Slices
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button variant="ghost" onClick={() => navigate("/slices")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Edit Network Slice</h1>
            <p className="text-gray-600">Configure and manage slice settings</p>
          </div>
        </div>
      </div>

      <EditSliceForm
        slice={slice}
        slaProfile={slaProfile}
        onSave={handleSave}
        onCancel={handleCancel}
        loading={loading}
      />
    </div>
  )
} 