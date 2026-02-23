import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useToast } from "@/hooks/use-toast"
import { resourceProfilesApi, ResourceProfileDto } from "@/api/resourceProfiles"
import { Plus, Search, Edit, ArrowLeft, Database, Eye } from "lucide-react"
import { useLanguage } from "@/contexts/LanguageContext"

export default function ResourceProfilesListPage() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { toast } = useToast()
  const [profiles, setProfiles] = useState<ResourceProfileDto[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")

  useEffect(() => {
    loadResourceProfiles()
  }, [])

  const loadResourceProfiles = async () => {
    try {
      setLoading(true)
      const data = await resourceProfilesApi.getAll()
      setProfiles(data)
    } catch (error) {
      console.error("Error loading resource profiles:", error)
      toast({
        title: t('toast.error'),
        description: t('resourceProfiles.load.error'),
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const filteredProfiles = profiles.filter(profile => {
    const matchesSearch = profile.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === "all" || profile.status === statusFilter
    return matchesSearch && matchesStatus
  })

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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading resource profiles...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button variant="ghost" onClick={() => navigate("/dashboard")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Resource Profiles</h1>
            <p className="text-gray-600">Manage network resource profiles</p>
          </div>
        </div>
        <Button onClick={() => navigate("/resource-profiles/create")}>
          <Plus className="h-4 w-4 mr-2" />
          Create Profile
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
             <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
              {t('common.search')} & Filter
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
                <Input
                placeholder={t('slaProfiles.searchPlaceholder')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder={t('slaProfiles.filterByStatus')} />
                </SelectTrigger>
                <SelectContent>
                   <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="Draft">Draft</SelectItem>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Deactive">Deactive</SelectItem>
                  <SelectItem value="Terminated">Terminated</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Profiles Table */}
      <Card>
        <CardHeader>
             <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
              Resource Profiles ({filteredProfiles.length})
          </CardTitle>
          <CardDescription>
            Manage network resource profiles for slice configuration
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredProfiles.length === 0 ? (
            <div className="text-center py-8">
              <Database className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Resource Profiles</h3>
              <p className="text-gray-600 mb-4">
                {searchTerm || statusFilter !== "all" 
                  ? "No profiles match your search criteria" 
                  : "Get started by creating your first resource profile"}
              </p>
              {!searchTerm && statusFilter === "all" && (
                <Button onClick={() => navigate("/resource-profiles/create")}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create First Profile
                </Button>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                   <TableHead>{t('resourceProfiles.table.name')}</TableHead>
                   <TableHead>{t('resourceProfiles.table.status')}</TableHead>
                   <TableHead>{t('resourceProfiles.table.totalBandwidth')}</TableHead>
                   <TableHead>{t('resourceProfiles.table.maxRanChannels')}</TableHead>
                   <TableHead>{t('resourceProfiles.table.nfCapacities')}</TableHead>
                   <TableHead>{t('resourceProfiles.table.created')}</TableHead>
                   <TableHead>{t('resourceProfiles.table.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProfiles.map((profile) => (
                  <TableRow key={profile.id}>
                    <TableCell className="font-medium">{profile.name}</TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(profile.status)}>
                        {profile.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{profile.totalBandwidthMhz} MHz</TableCell>
                    <TableCell>{profile.maxRanChannels}</TableCell>
                    <TableCell>
                      {profile.nfCapacities?.length || 0} NF(s)
                    </TableCell>
                    <TableCell>
                      {new Date(profile.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(`/resource-profiles/${profile.id}`)}
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(`/resource-profiles/${profile.id}/edit`)}
                          title="Edit Profile"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
} 