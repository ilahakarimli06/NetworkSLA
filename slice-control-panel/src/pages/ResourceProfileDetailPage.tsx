import { useState, useEffect } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { resourceProfilesApi } from "@/api/resourceProfiles"
import { useLanguage } from "@/contexts/LanguageContext"
import { ArrowLeft, Edit, Database, Wifi, Server } from "lucide-react"

interface ResourceProfileDetail {
  id: string
  name: string
  totalBandwidthMhz: number
  maxRanChannels: number
  status: string
  createdAt: string
  nfCapacities: Array<{
    nfType: string
    maxInstances: number
  }>
}

export default function ResourceProfileDetailPage() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState<ResourceProfileDetail | null>(null)
  const [profileNotFound, setProfileNotFound] = useState(false)

  useEffect(() => {
    if (id) {
      loadResourceProfile()
    }
  }, [id])

  const loadResourceProfile = async () => {
    try {
      setLoading(true)
      const data = await resourceProfilesApi.getById(id!)
      setProfile(data)
    } catch (error) {
      console.error("Error loading resource profile:", error)
      setProfileNotFound(true)
      toast({
        title: t('toast.error'),
        description: t('resourceProfiles.load.error'),
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Active":
        return "bg-green-100 text-green-800"
      case "Draft":
        return "bg-gray-100 text-gray-800"
      case "Deactive":
        return "bg-yellow-100 text-yellow-800"
      case "Terminated":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('tr-TR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading resource profile...</p>
        </div>
      </div>
    )
  }

  if (profileNotFound || !profile) {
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
            <h1 className="text-2xl font-bold text-gray-900">Resource Profile Details</h1>
            <p className="text-gray-600">View complete profile information</p>
          </div>
        </div>
        <Button onClick={() => navigate(`/resource-profiles/${id}/edit`)}>
          <Edit className="h-4 w-4 mr-2" />
          Edit Profile
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Basic Information
            </CardTitle>
            <CardDescription>Core profile details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-500">Profile Name</span>
              <span className="text-sm text-gray-900 font-semibold">{profile.name}</span>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-500">Status</span>
              <Badge className={getStatusColor(profile.status)}>
                {profile.status}
              </Badge>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-500">Created At</span>
              <span className="text-sm text-gray-900">{formatDate(profile.createdAt)}</span>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-500">Profile ID</span>
              <span className="text-sm text-gray-900 font-mono">{profile.id}</span>
            </div>
          </CardContent>
        </Card>

        {/* Resource Specifications */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wifi className="h-5 w-5" />
              Resource Specifications
            </CardTitle>
            <CardDescription>Network resource configuration</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-500">Total Bandwidth</span>
              <span className="text-sm text-gray-900 font-semibold">
                {profile.totalBandwidthMhz} MHz
              </span>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-500">Max RAN Channels</span>
              <span className="text-sm text-gray-900 font-semibold">
                {profile.maxRanChannels} channels
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Network Function Capacities */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Server className="h-5 w-5" />
              Network Function Capacities
            </CardTitle>
            <CardDescription>Configured NF instance limits</CardDescription>
          </CardHeader>
          <CardContent>
            {profile.nfCapacities.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {profile.nfCapacities.map((capacity, index) => (
                  <div key={index} className="flex items-center justify-between p-4 border rounded-lg bg-gray-50">
                    <div className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{capacity.nfType}</p>
                        <p className="text-xs text-gray-500">Network Function</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="ml-2">
                      {capacity.maxInstances} instances
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Server className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No NF capacities configured</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
} 