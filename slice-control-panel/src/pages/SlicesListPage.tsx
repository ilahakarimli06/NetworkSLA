"use client"

import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card"
import { Button } from "../components/ui/button"
import { Input } from "../components/ui/input"
import { Badge } from "../components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select"
import { useToast } from "../components/ui/use-toast"
import { Plus, Search, Eye, Edit, Trash2, ArrowUpDown, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react"
import { ConfirmDialog } from "../components/ui/confirm-dialog"
import { useLanguage } from "@/contexts/LanguageContext"
import { useNetworkSlices } from "../hooks/useNetworkSlices"
import { NetworkSliceDto, PriorityLevel, IsolationLevel, Status } from "../types/api"

export function SlicesListPage() {
  const { t } = useLanguage()
  const { data: slices, loading, error, refresh, refreshIncludingTerminated, delete: deleteSlice, updateStatus } = useNetworkSlices()
  const [searchTerm, setSearchTerm] = useState("")
  const [sortField, setSortField] = useState<"name" | "createdAt">("name")
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc")
  const [currentPage, setCurrentPage] = useState(1)
  const [priorityFilter, setPriorityFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [itemsPerPage, setItemsPerPage] = useState(20)

  const [deleteSliceId, setDeleteSliceId] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const navigate = useNavigate()
  const { toast } = useToast()

  // Auto-refresh when status filter changes to/from Terminated
  useEffect(() => {
    if (statusFilter === "Terminated") {
      refreshIncludingTerminated()
    } else {
      refresh()
    }
  }, [statusFilter, refresh, refreshIncludingTerminated])

  // Debug: API'den gelen veriyi kontrol et
  console.log('Slices data:', slices)
  console.log('First slice:', slices[0])
  if (slices[0]) {
    console.log('First slice status type:', typeof slices[0].status, 'Value:', slices[0].status)
    console.log('First slice priority type:', typeof slices[0].priority, 'Value:', slices[0].priority)
  }

  const handleDelete = async (id: string) => {
    try {
      setIsDeleting(true)
      const success = await deleteSlice(id)
      
      if (success) {
        toast({
          title: t('toast.success'),
          description: t('slices.delete.success'),
        })
      } else {
        toast({
          title: t('toast.error'), 
          description: t('slices.delete.error'),
          variant: "destructive",
        })
      }
    } catch (error: any) {
      // Handle specific error cases with user-friendly messages
      let errorMessage = t('slices.delete.error')
      
      if (error?.message?.includes("Cannot delete slice with status 'Active'")) {
        errorMessage = "Active status'teki slice'lar silinemez. Önce slice'ı Draft status'e almanız gerekiyor."
      } else if (error?.message?.includes("Only Draft slices can be deleted")) {
        errorMessage = "Sadece Draft status'teki slice'lar silinebilir. Bu slice'ı silmek için önce status'ünü değiştirin."
      } else if (error?.status === 400) {
        errorMessage = "Slice silinemedi: Geçersiz istek"
      } else if (error?.status === 403) {
        errorMessage = "Slice silinemedi: Yetkiniz yok"
      } else if (error?.status === 404) {
        errorMessage = "Slice bulunamadı"
      } else if (error?.status === 500) {
        errorMessage = "Sunucu hatası: Lütfen daha sonra tekrar deneyin"
      }
      
      toast({
        title: "Silme Hatası",
        description: errorMessage,
        variant: "destructive",
      })
      
      console.error('Delete error details:', error)
    } finally {
      setIsDeleting(false)
      setDeleteSliceId(null)
    }
  }





  const handleRefresh = async () => {
    try {
      // If showing terminated filter, fetch including terminated
      if (statusFilter === "Terminated") {
        await refreshIncludingTerminated()
      } else {
        await refresh()
      }
      toast({
        title: t('toast.success'),
        description: t('slices.refresh.success'),
      })
    } catch (error) {
      toast({
        title: t('toast.error'),
        description: t('slices.refresh.error'),
        variant: "destructive",
      })
    }
  }

  const getPriorityColor = (priority: PriorityLevel) => {
    switch (priority) {
      case PriorityLevel.Level1:
        return "bg-red-100 text-red-800"
      case PriorityLevel.Level2:
        return "bg-yellow-100 text-yellow-800"
      case PriorityLevel.Level3:
        return "bg-green-100 text-green-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getIsolationColor = (isolation: IsolationLevel) => {
    return isolation === IsolationLevel.Hard 
      ? "bg-purple-100 text-purple-800" 
      : "bg-blue-100 text-blue-800"
  }

  const getStatusColor = (status: Status) => {
    switch (status) {
      case Status.Draft:
        return "bg-gray-100 text-gray-800"
      case Status.Active:
        return "bg-green-100 text-green-800"
      case Status.Deactive:
        return "bg-orange-100 text-orange-800"
      case Status.Terminated:
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getStatusFromNumber = (statusNumber: number): Status => {
    switch (statusNumber) {
      case 0: return Status.Draft
      case 1: return Status.Active  
      case 2: return Status.Deactive
      case 3: return Status.Terminated
      default: return Status.Draft
    }
  }

  const getPriorityFromNumber = (priorityNumber: number): PriorityLevel => {
    switch (priorityNumber) {
      case 1: return PriorityLevel.Level1
      case 2: return PriorityLevel.Level2
      case 3: return PriorityLevel.Level3
      default: return PriorityLevel.Level3
    }
  }

  // Helper function to check if slice can be deleted
  const canDeleteSlice = (slice: NetworkSlice) => {
    const status = typeof slice.status === 'string' ? slice.status : getStatusFromNumber(slice.status as any)
    // Soft delete: Can delete Draft and Deactive slices (will become Terminated)
    // Cannot delete: Active slices (must be deactivated first) or Terminated slices (already deleted)
    return status === Status.Draft || status === Status.Deactive
  }

  // Helper function to check if slice can be edited
  const canEditSlice = (slice: NetworkSlice) => {
    const status = typeof slice.status === 'string' ? slice.status : getStatusFromNumber(slice.status as any)
    // Can edit: Draft, Active, and Deactive slices
    // Cannot edit: Terminated slices (they are soft deleted)
    return status !== Status.Terminated
  }

  // Helper function to get delete warning message
  const getDeleteWarningMessage = (slice: NetworkSlice) => {
    const status = typeof slice.status === 'string' ? slice.status : getStatusFromNumber(slice.status as any)
    
    switch (status) {
      case Status.Active:
        return "Bu slice şu anda Active durumunda. Silmek için önce Deactive durumuna almanız gerekiyor."
      case Status.Draft:
        return "Bu Draft slice silinecek ve Terminated durumuna geçecek. Bu işlem geri alınamaz."
      case Status.Deactive:
        return "Bu Deactive slice silinecek ve Terminated durumuna geçecek. Bu işlem geri alınamaz."
      case Status.Terminated:
        return "Bu slice zaten silinmiş durumda (Terminated)."
      default:
        return ""
    }
  }

  const getIsolationFromNumber = (isolationNumber: number): IsolationLevel => {
    switch (isolationNumber) {
      case 0: return IsolationLevel.Hard
      case 1: return IsolationLevel.Soft
      default: return IsolationLevel.Soft
    }
  }

  const getValidStatusTransitions = (currentStatus: Status): Status[] => {
    switch (currentStatus) {
      case Status.Draft:
        return [Status.Active, Status.Terminated]
      case Status.Active:
        return [Status.Deactive, Status.Terminated]
      case Status.Deactive:
        return [Status.Active, Status.Terminated]
      case Status.Terminated:
        return [] // Final state
      default:
        return []
    }
  }

  const filteredSlices = slices.filter((slice) => {
    // Search filter
    const matchesSearch = searchTerm === "" || 
      slice.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      slice.sliceDifferentiator.toLowerCase().includes(searchTerm.toLowerCase())

    // Priority filter
    const slicePriority = typeof slice.priority === 'string' 
      ? slice.priority as PriorityLevel 
      : getPriorityFromNumber(slice.priority as any)
    const matchesPriority = priorityFilter === "all" || slicePriority === priorityFilter

    // Status filter
    const sliceStatus = typeof slice.status === 'string' 
      ? slice.status as Status 
      : getStatusFromNumber(slice.status as any)
    const matchesStatus = statusFilter === "all" || sliceStatus === statusFilter

    return matchesSearch && matchesPriority && matchesStatus
  })

  const sortedSlices = [...filteredSlices].sort((a, b) => {
    const aValue = sortField === "name" ? a.name : a.createdAt
    const bValue = sortField === "name" ? b.name : b.createdAt

    if (sortDirection === "asc") {
      return aValue.localeCompare(bValue)
    } else {
      return bValue.localeCompare(aValue)
    }
  })

  const totalPages = Math.ceil(sortedSlices.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const paginatedSlices = sortedSlices.slice(startIndex, startIndex + itemsPerPage)

  const handleSort = (field: "name" | "createdAt") => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortDirection("asc")
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  // Show error state
  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{t('networkSlices.title')}</h1>
            <p className="text-gray-600 mt-2">{t('networkSlices.manageDesc')}</p>
          </div>
          <Button onClick={handleRefresh} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            {t('networkSlices.retry')}
          </Button>
        </div>
        
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <h3 className="text-lg font-medium text-red-900 mb-2">{t('networkSlices.errorLoading')}</h3>
              <p className="text-red-600 mb-4">{error}</p>
              <Button onClick={handleRefresh} variant="outline">
                {t('networkSlices.retry')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <div className="flex-shrink-0 p-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{t('networkSlices.title')}</h1>
            <p className="text-gray-600 mt-2">{t('networkSlices.manageDesc')}</p>
          </div>
          <div className="flex space-x-2">
            <Button onClick={handleRefresh} variant="outline" disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              {t('networkSlices.refresh')}
            </Button>
            <Button 
              onClick={() => navigate("/slices/create")}
              className="bg-green-600 hover:bg-green-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              {t('networkSlices.create')}
            </Button>
          </div>
        </div>
      </div>

      <div className="flex-shrink-0 px-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row gap-4">
              {/* Search Bar */}
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder={t('networkSlices.searchPlaceholder')}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              {/* Priority Filter */}
              <div className="w-full sm:w-48">
                <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                  <SelectTrigger>
                  <SelectValue placeholder={t('networkSlices.filterByPriority')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Priorities</SelectItem>
                    <SelectItem value={PriorityLevel.Level1}>Level 1 (High)</SelectItem>
                    <SelectItem value={PriorityLevel.Level2}>Level 2 (Medium)</SelectItem>
                    <SelectItem value={PriorityLevel.Level3}>Level 3 (Low)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              {/* Status Filter */}
              <div className="w-full sm:w-48">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                  <SelectValue placeholder={t('networkSlices.filterByStatus')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value={Status.Draft}>Draft</SelectItem>
                    <SelectItem value={Status.Active}>Active</SelectItem>
                    <SelectItem value={Status.Deactive}>Deactive</SelectItem>
                    <SelectItem value={Status.Terminated}>Terminated</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              {/* Items per Page */}
              <div className="w-full sm:w-32">
                <Select value={itemsPerPage.toString()} onValueChange={(value) => {
                  setItemsPerPage(Number(value))
                  setCurrentPage(1) // Reset to first page when changing items per page
                }}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10 / page</SelectItem>
                    <SelectItem value="20">20 / page</SelectItem>
                    <SelectItem value="50">50 / page</SelectItem>
                    <SelectItem value="100">Show All</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex-1 min-h-0 px-6 pb-6">
        <Card className="h-full flex flex-col">
          <CardHeader className="flex-shrink-0">
            <CardTitle>{t('networkSlices.title')} ({filteredSlices.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-0 flex-1 min-h-0">
            {loading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              <>
                <div className="relative h-full">
                  <div className="overflow-auto h-full">
                  <Table>
                    <TableHeader className="sticky top-0 z-10 bg-white border-b">
                      <TableRow>
                        <TableHead className="bg-white">
                          <Button variant="ghost" onClick={() => handleSort("name")} className="h-auto p-0 font-medium">
                            {t('networkSlices.table.name')}
                            <ArrowUpDown className="ml-2 h-4 w-4" />
                          </Button>
                        </TableHead>
                        <TableHead className="bg-white">{t('networkSlices.table.sst')}</TableHead>
                        <TableHead className="bg-white">{t('networkSlices.table.differentiator')}</TableHead>
                        <TableHead className="bg-white">{t('networkSlices.table.bandwidth')}</TableHead>
                        <TableHead className="bg-white">{t('networkSlices.table.gbrmbr')}</TableHead>
                        <TableHead className="bg-white">{t('networkSlices.table.latencyReq')}</TableHead>
                        <TableHead className="bg-white">{t('networkSlices.table.priority')}</TableHead>
                        <TableHead className="bg-white">{t('networkSlices.table.isolation')}</TableHead>
                        <TableHead className="bg-white">{t('networkSlices.table.status')}</TableHead>
                        <TableHead className="bg-white">
                          <Button
                            variant="ghost"
                            onClick={() => handleSort("createdAt")}
                            className="h-auto p-0 font-medium"
                          >
                            {t('networkSlices.table.createdAt')}
                            <ArrowUpDown className="ml-2 h-4 w-4" />
                          </Button>
                        </TableHead>
                        <TableHead className="bg-white">{t('networkSlices.table.actions')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedSlices.map((slice) => (
                        <TableRow key={slice.id}>
                          <TableCell className="font-medium">{slice.name}</TableCell>
                          <TableCell>{slice.sliceServiceType}</TableCell>
                          <TableCell className="font-mono text-sm">{slice.sliceDifferentiator}</TableCell>
                          <TableCell>{slice.bandwidthMhz} MHz</TableCell>
                          <TableCell>
                            <div className="text-sm">
                              <div>GBR: {slice.gbrKbps} Kbps</div>
                              <div>MBR: {slice.mbrKbps} Kbps</div>
                            </div>
                          </TableCell>
                          <TableCell>{slice.latencyRequirementMs} ms</TableCell>
                          <TableCell>
                            <Badge className={getPriorityColor(
                              typeof slice.priority === 'string' 
                                ? slice.priority as PriorityLevel 
                                : getPriorityFromNumber(slice.priority as any)
                            )}>
                              {typeof slice.priority === 'string' 
                                ? slice.priority 
                                : getPriorityFromNumber(slice.priority as any)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge className={getIsolationColor(
                              typeof slice.isolation === 'string' 
                                ? slice.isolation as IsolationLevel 
                                : getIsolationFromNumber(slice.isolation as any)
                            )}>
                              {typeof slice.isolation === 'string' 
                                ? slice.isolation 
                                : getIsolationFromNumber(slice.isolation as any)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge className={`${getStatusColor(
                              typeof slice.status === 'string' 
                                ? slice.status as Status 
                                : getStatusFromNumber(slice.status as any)
                            )} text-sm px-3 py-1`}>
                              {typeof slice.status === 'string' 
                                ? slice.status 
                                : getStatusFromNumber(slice.status as any)}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-gray-500">{formatDate(slice.createdAt)}</TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <Button variant="ghost" size="sm" onClick={() => navigate(`/slices/${slice.id}`)}>
                                <Eye className="h-4 w-4" />
                              </Button>
                              {canEditSlice(slice) && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => navigate(`/slices/${slice.id}/edit`)}
                                  title="Slice'ı düzenle"
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                              )}
                              {canDeleteSlice(slice) && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setDeleteSliceId(slice.id)}
                                  className="text-red-600 hover:text-red-700"
                                  disabled={isDeleting}
                                  title="Slice'ı sil"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4 px-6 pb-4">
                  <div className="text-sm text-gray-500">
                    {t('networkSlices.pagination.showing')
                      .replace('{from}', String(startIndex + 1))
                      .replace('{to}', String(Math.min(startIndex + itemsPerPage, sortedSlices.length)))
                      .replace('{total}', String(sortedSlices.length))}
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(currentPage - 1)}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      {t('networkSlices.pagination.previous')}
                    </Button>
                    <span className="text-sm">
                      {t('networkSlices.pagination.pageOf')
                        .replace('{page}', String(currentPage))
                        .replace('{totalPages}', String(totalPages))}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(currentPage + 1)}
                      disabled={currentPage === totalPages}
                    >
                      {t('networkSlices.pagination.next')}
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}

              {paginatedSlices.length === 0 && (
                <div className="text-center py-8 px-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">{t('networkSlices.empty.title')}</h3>
                  <p className="text-gray-500">
                    {searchTerm
                      ? t('networkSlices.empty.tryAdjust')
                      : t('networkSlices.empty.createFirst')}
                  </p>
                </div>
              )}
            </>
          )}
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={!!deleteSliceId}
        onOpenChange={() => setDeleteSliceId(null)}
        title={t('networkSlices.confirm.deleteTitle')}
        description={t('networkSlices.confirm.deleteDesc')}
        onConfirm={() => deleteSliceId && handleDelete(deleteSliceId)}
        showWarning={deleteSliceId ? !canDeleteSlice(slices.find(s => s.id === deleteSliceId)!) : false}
        warningMessage={deleteSliceId ? getDeleteWarningMessage(slices.find(s => s.id === deleteSliceId)!) : ""}
      />


    </div>
  )
}
