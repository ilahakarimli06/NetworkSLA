"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card"
import { Button } from "./ui/button"
import { Badge } from "./ui/badge"
import { Input } from "./ui/input"
import { Label } from "./ui/label"
import { Textarea } from "./ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs"
import { Slider } from "./ui/slider"
import { useToast } from "./ui/use-toast"
import {
  Plus,
  Edit,
  Trash2,
  Network,
  Smartphone,
  Zap,
  Wifi,
  CheckCircle,
  AlertTriangle,
  Clock,
  Search,
  Filter,
} from "lucide-react"

interface NetworkSlice {
  id: string
  name: string
  description: string
  sst: "eMBB" | "URLLC" | "mMTC"
  differentiator: string
  priority: "Critical" | "High" | "Normal"
  latency: number
  throughput: number
  reliability: number
  status: "active" | "inactive" | "maintenance"
  createdAt: string
  lastModified: string
}

const mockSlices: NetworkSlice[] = [
  {
    id: "1",
    name: "Emergency Services",
    description: "Ultra-reliable slice for emergency communications",
    sst: "URLLC",
    differentiator: "emergency-001",
    priority: "Critical",
    latency: 1,
    throughput: 100,
    reliability: 99.999,
    status: "active",
    createdAt: "2024-01-15",
    lastModified: "2024-01-20",
  },
  {
    id: "2",
    name: "Video Streaming",
    description: "High-bandwidth slice for video streaming services",
    sst: "eMBB",
    differentiator: "video-streaming-002",
    priority: "High",
    latency: 20,
    throughput: 1000,
    reliability: 99.9,
    status: "active",
    createdAt: "2024-01-10",
    lastModified: "2024-01-18",
  },
  {
    id: "3",
    name: "IoT Sensors",
    description: "Massive connectivity for IoT sensor networks",
    sst: "mMTC",
    differentiator: "iot-sensors-003",
    priority: "Normal",
    latency: 100,
    throughput: 10,
    reliability: 99.5,
    status: "maintenance",
    createdAt: "2024-01-05",
    lastModified: "2024-01-19",
  },
]

export function SliceManagement() {
  const [slices, setSlices] = useState<NetworkSlice[]>(mockSlices)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingSlice, setEditingSlice] = useState<NetworkSlice | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState<string>("all")
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    sst: "",
    differentiator: "",
    priority: "",
    latency: [10],
    throughput: [100],
    reliability: [99.9],
    isolationType: "soft",
    schedulerAlgorithm: "proportional-fair",
    chargingModel: "volume-based",
  })

  const getSSTIcon = (sst: string) => {
    switch (sst) {
      case "eMBB":
        return <Smartphone className="h-4 w-4" />
      case "URLLC":
        return <Zap className="h-4 w-4" />
      case "mMTC":
        return <Wifi className="h-4 w-4" />
      default:
        return <Network className="h-4 w-4" />
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "Critical":
        return "bg-red-100 text-red-800 border-red-200"
      case "High":
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
      case "Normal":
        return "bg-green-100 text-green-800 border-green-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case "inactive":
        return <AlertTriangle className="h-4 w-4 text-red-600" />
      case "maintenance":
        return <Clock className="h-4 w-4 text-yellow-600" />
      default:
        return <CheckCircle className="h-4 w-4 text-green-600" />
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const newSlice: NetworkSlice = {
        id: editingSlice?.id || Date.now().toString(),
        name: formData.name,
        description: formData.description,
        sst: formData.sst as "eMBB" | "URLLC" | "mMTC",
        differentiator: formData.differentiator,
        priority: formData.priority as "Critical" | "High" | "Normal",
        latency: formData.latency[0],
        throughput: formData.throughput[0],
        reliability: formData.reliability[0],
        status: "active",
        createdAt: editingSlice?.createdAt || new Date().toISOString().split("T")[0],
        lastModified: new Date().toISOString().split("T")[0],
      }

      if (editingSlice) {
        setSlices(slices.map((slice) => (slice.id === editingSlice.id ? newSlice : slice)))
        toast({
          title: "Slice Updated",
          description: "Network slice has been successfully updated.",
        })
      } else {
        setSlices([...slices, newSlice])
        toast({
          title: "Slice Created",
          description: "New network slice has been successfully created.",
        })
      }

      resetForm()
      setIsCreateDialogOpen(false)
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save network slice. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      sst: "",
      differentiator: "",
      priority: "",
      latency: [10],
      throughput: [100],
      reliability: [99.9],
      isolationType: "soft",
      schedulerAlgorithm: "proportional-fair",
      chargingModel: "volume-based",
    })
    setEditingSlice(null)
  }

  const handleEdit = (slice: NetworkSlice) => {
    setEditingSlice(slice)
    setFormData({
      name: slice.name,
      description: slice.description,
      sst: slice.sst,
      differentiator: slice.differentiator,
      priority: slice.priority,
      latency: [slice.latency],
      throughput: [slice.throughput],
      reliability: [slice.reliability],
      isolationType: "soft",
      schedulerAlgorithm: "proportional-fair",
      chargingModel: "volume-based",
    })
    setIsCreateDialogOpen(true)
  }

  const handleDelete = async (id: string) => {
    try {
      setSlices(slices.filter((slice) => slice.id !== id))
      toast({
        title: "Slice Deleted",
        description: "Network slice has been successfully deleted.",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete network slice. Please try again.",
        variant: "destructive",
      })
    }
  }



  const filteredSlices = slices.filter((slice) => {
    const matchesSearch =
      slice.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      slice.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesFilter = filterStatus === "all" || slice.status === filterStatus
    return matchesSearch && matchesFilter
  })

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Network Slice Management</h1>
          <p className="text-gray-600 mt-2">
            Create, configure, and manage network slices for different service requirements
          </p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus className="h-4 w-4 mr-2" />
              Create New Slice
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingSlice ? "Edit Network Slice" : "Create New Network Slice"}</DialogTitle>
              <DialogDescription>
                Configure the parameters for your network slice. All fields marked with * are required.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-6">
              <Tabs defaultValue="basic" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="basic">Basic Configuration</TabsTrigger>
                  <TabsTrigger value="performance">Performance Requirements</TabsTrigger>
                  <TabsTrigger value="advanced">Advanced Settings</TabsTrigger>
                </TabsList>

                <TabsContent value="basic" className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="name">Slice Name *</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Enter slice name"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="differentiator">Slice Differentiator *</Label>
                      <Input
                        id="differentiator"
                        value={formData.differentiator}
                        onChange={(e) => setFormData({ ...formData, differentiator: e.target.value })}
                        placeholder="e.g., emergency-001"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Describe the purpose and use case of this slice"
                      rows={3}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="sst">SST (Slice Service Type) *</Label>
                      <Select value={formData.sst} onValueChange={(value) => setFormData({ ...formData, sst: value })}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select SST type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="eMBB">
                            <div className="flex items-center">
                              <Smartphone className="h-4 w-4 mr-2" />
                              eMBB - Enhanced Mobile Broadband
                            </div>
                          </SelectItem>
                          <SelectItem value="URLLC">
                            <div className="flex items-center">
                              <Zap className="h-4 w-4 mr-2" />
                              URLLC - Ultra-Reliable Low Latency
                            </div>
                          </SelectItem>
                          <SelectItem value="mMTC">
                            <div className="flex items-center">
                              <Wifi className="h-4 w-4 mr-2" />
                              mMTC - Massive Machine Type Communication
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="priority">Priority Level *</Label>
                      <Select
                        value={formData.priority}
                        onValueChange={(value) => setFormData({ ...formData, priority: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Critical">Critical - Mission critical services</SelectItem>
                          <SelectItem value="High">High - Important services</SelectItem>
                          <SelectItem value="Normal">Normal - Standard services</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="performance" className="space-y-6">
                  <div>
                    <Label>Maximum Latency: {formData.latency[0]}ms</Label>
                    <Slider
                      value={formData.latency}
                      onValueChange={(value) => setFormData({ ...formData, latency: value })}
                      max={1000}
                      min={1}
                      step={1}
                      className="mt-2"
                    />
                    <div className="flex justify-between text-xs text-gray-500 mt-1">
                      <span>1ms</span>
                      <span>1000ms</span>
                    </div>
                  </div>

                  <div>
                    <Label>Minimum Throughput: {formData.throughput[0]} Mbps</Label>
                    <Slider
                      value={formData.throughput}
                      onValueChange={(value) => setFormData({ ...formData, throughput: value })}
                      max={10000}
                      min={1}
                      step={10}
                      className="mt-2"
                    />
                    <div className="flex justify-between text-xs text-gray-500 mt-1">
                      <span>1 Mbps</span>
                      <span>10 Gbps</span>
                    </div>
                  </div>

                  <div>
                    <Label>Reliability: {formData.reliability[0]}%</Label>
                    <Slider
                      value={formData.reliability}
                      onValueChange={(value) => setFormData({ ...formData, reliability: value })}
                      max={99.999}
                      min={90}
                      step={0.001}
                      className="mt-2"
                    />
                    <div className="flex justify-between text-xs text-gray-500 mt-1">
                      <span>90%</span>
                      <span>99.999%</span>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="advanced" className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="isolation">Isolation Type</Label>
                      <Select
                        value={formData.isolationType}
                        onValueChange={(value) => setFormData({ ...formData, isolationType: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="soft">Soft Isolation</SelectItem>
                          <SelectItem value="hard">Hard Isolation</SelectItem>
                          <SelectItem value="hybrid">Hybrid Isolation</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="scheduler">Scheduler Algorithm</Label>
                      <Select
                        value={formData.schedulerAlgorithm}
                        onValueChange={(value) => setFormData({ ...formData, schedulerAlgorithm: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="proportional-fair">Proportional Fair</SelectItem>
                          <SelectItem value="round-robin">Round Robin</SelectItem>
                          <SelectItem value="max-throughput">Max Throughput</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="charging">Charging Model</Label>
                    <Select
                      value={formData.chargingModel}
                      onValueChange={(value) => setFormData({ ...formData, chargingModel: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="volume-based">Volume-based</SelectItem>
                        <SelectItem value="time-based">Time-based</SelectItem>
                        <SelectItem value="event-based">Event-based</SelectItem>
                        <SelectItem value="flat-rate">Flat Rate</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </TabsContent>
              </Tabs>

              <div className="flex justify-end space-x-2 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    resetForm()
                    setIsCreateDialogOpen(false)
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? "Saving..." : editingSlice ? "Update Slice" : "Create Slice"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search slices by name or description..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-40">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="maintenance">Maintenance</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Slices Table */}
      <Card>
        <CardHeader>
          <CardTitle>Network Slices ({filteredSlices.length})</CardTitle>
          <CardDescription>Manage and monitor all network slices in your infrastructure</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Slice Details</TableHead>
                <TableHead>SST</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Performance</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last Modified</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSlices.map((slice) => (
                <TableRow key={slice.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{slice.name}</div>
                      <div className="text-sm text-gray-500">{slice.description}</div>
                      <div className="text-xs text-gray-400 mt-1">ID: {slice.differentiator}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      {getSSTIcon(slice.sst)}
                      <span className="text-sm">{slice.sst}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={getPriorityColor(slice.priority)}>{slice.priority}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm space-y-1">
                      <div>Latency: {slice.latency}ms</div>
                      <div>Throughput: {slice.throughput} Mbps</div>
                      <div>Reliability: {slice.reliability}%</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={`${
                      slice.status === "active" 
                        ? "text-green-600 bg-green-100" 
                        : slice.status === "inactive"
                        ? "text-orange-600 bg-orange-100"
                        : "text-red-600 bg-red-100"
                    } text-sm px-3 py-1`}>
                      <div className="flex items-center space-x-1">
                        {getStatusIcon(slice.status)}
                        <span className="capitalize">{slice.status}</span>
                      </div>
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-gray-500">{slice.lastModified}</TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(slice)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(slice.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {filteredSlices.length === 0 && (
            <div className="text-center py-8">
              <Network className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No slices found</h3>
              <p className="text-gray-500">
                {searchTerm || filterStatus !== "all"
                  ? "Try adjusting your search or filter criteria"
                  : "Create your first network slice to get started"}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
