"use client"

import type React from "react"
import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card"
import { Button } from "./ui/button"
import { Badge } from "./ui/badge"
import { Input } from "./ui/input"
import { Label } from "./ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select"
import { Textarea } from "./ui/textarea"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table"
import { Plus, Edit, Trash2, Smartphone, Zap, Wifi, AlertTriangle, CheckCircle, Clock } from "lucide-react"

interface NetworkSlice {
  id: string
  name: string
  description: string
  sst: "eMBB" | "URLLC" | "mMTC"
  differentiator: string
  priority: "Level 1 (Critical)" | "Level 2 (High)" | "Level 3 (Normal)"
  latency: number
  throughput: number
  reliability: number
  status: "active" | "inactive" | "maintenance"
}

export default function NetworkSlicesTab() {
  const [slices, setSlices] = useState<NetworkSlice[]>([
    {
      id: "1",
      name: "Emergency Services Slice",
      description: "Kritik acil durum servisleri için optimize edilmiş slice",
      sst: "URLLC",
      differentiator: "emergency-001",
      priority: "Level 1 (Critical)",
      latency: 1,
      throughput: 100,
      reliability: 99.999,
      status: "active",
    },
    {
      id: "2",
      name: "Video Streaming Slice",
      description: "Yüksek kaliteli video streaming için optimize edilmiş",
      sst: "eMBB",
      differentiator: "video-streaming-002",
      priority: "Level 2 (High)",
      latency: 20,
      throughput: 1000,
      reliability: 99.9,
      status: "active",
    },
    {
      id: "3",
      name: "IoT Sensors Slice",
      description: "Büyük ölçekli IoT sensör ağları için",
      sst: "mMTC",
      differentiator: "iot-sensors-003",
      priority: "Level 3 (Normal)",
      latency: 100,
      throughput: 10,
      reliability: 99.5,
      status: "active",
    },
  ])

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingSlice, setEditingSlice] = useState<NetworkSlice | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    sst: "",
    differentiator: "",
    priority: "",
    latency: "",
    throughput: "",
    reliability: "",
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
        return <Wifi className="h-4 w-4" />
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "Level 1 (Critical)":
        return "bg-red-100 text-red-800 border-red-200"
      case "Level 2 (High)":
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
      case "Level 3 (Normal)":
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    // Validate reliability before processing
    const reliabilityValue = Number.parseFloat(formData.reliability)
    if (isNaN(reliabilityValue) || reliabilityValue < 0 || reliabilityValue >= 100) {
      alert("Reliability must be between 0 and less than 100")
      return
    }

    const newSlice: NetworkSlice = {
      id: editingSlice?.id || Date.now().toString(),
      name: formData.name,
      description: formData.description,
      sst: formData.sst as "eMBB" | "URLLC" | "mMTC",
      differentiator: formData.differentiator,
      priority: formData.priority as "Level 1 (Critical)" | "Level 2 (High)" | "Level 3 (Normal)",
      latency: Number.parseInt(formData.latency),
      throughput: Number.parseInt(formData.throughput),
      reliability: reliabilityValue,
      status: "active",
    }

    if (editingSlice) {
      setSlices(slices.map((slice) => (slice.id === editingSlice.id ? newSlice : slice)))
    } else {
      setSlices([...slices, newSlice])
    }

    setFormData({
      name: "",
      description: "",
      sst: "",
      differentiator: "",
      priority: "",
      latency: "",
      throughput: "",
      reliability: "",
    })
    setEditingSlice(null)
    setIsCreateDialogOpen(false)
  }

  const handleEdit = (slice: NetworkSlice) => {
    setEditingSlice(slice)
    setFormData({
      name: slice.name,
      description: slice.description,
      sst: slice.sst,
      differentiator: slice.differentiator,
      priority: slice.priority,
      latency: slice.latency.toString(),
      throughput: slice.throughput.toString(),
      reliability: slice.reliability.toString(),
    })
    setIsCreateDialogOpen(true)
  }

  const handleDelete = (id: string) => {
    setSlices(slices.filter((slice) => slice.id !== id))
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-[#23408d]">Network Slices Management</h2>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#23408d] hover:bg-[#1a3270] text-white">
              <Plus className="h-4 w-4 mr-2" />
              Create New Slice
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingSlice ? "Edit Network Slice" : "Create New Network Slice"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Slice Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter slice name"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="differentiator">Slice Differentiator</Label>
                  <Input
                    id="differentiator"
                    value={formData.differentiator}
                    onChange={(e) => setFormData({ ...formData, differentiator: e.target.value })}
                    placeholder="slice-diff-001"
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
                  placeholder="Enter slice description"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="sst">SST (Slice Service Type)</Label>
                  <Select value={formData.sst} onValueChange={(value) => setFormData({ ...formData, sst: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select SST" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="eMBB">eMBB - Enhanced Mobile Broadband</SelectItem>
                      <SelectItem value="URLLC">URLLC - Ultra-Reliable Low Latency</SelectItem>
                      <SelectItem value="mMTC">mMTC - Massive Machine Type Communication</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="priority">Priority Level</Label>
                  <Select
                    value={formData.priority}
                    onValueChange={(value) => setFormData({ ...formData, priority: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Level 1 (Critical)">Level 1 (Critical)</SelectItem>
                      <SelectItem value="Level 2 (High)">Level 2 (High)</SelectItem>
                      <SelectItem value="Level 3 (Normal)">Level 3 (Normal)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="latency">Latency (ms)</Label>
                  <Input
                    id="latency"
                    type="number"
                    value={formData.latency}
                    onChange={(e) => setFormData({ ...formData, latency: e.target.value })}
                    placeholder="1"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="throughput">Throughput (Mbps)</Label>
                  <Input
                    id="throughput"
                    type="number"
                    value={formData.throughput}
                    onChange={(e) => setFormData({ ...formData, throughput: e.target.value })}
                    placeholder="100"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="reliability">Reliability (%)</Label>
                  <Input
                    id="reliability"
                    type="number"
                    step="0.001"
                    min="0"
                    max="99.9999999999999"
                    value={formData.reliability}
                    onBlur={(e) => {
                      const value = parseFloat(e.target.value);
                      if (isNaN(value) || value < 0) {
                        e.target.value = "0";
                        setFormData({ ...formData, reliability: "0" });
                      } else if (value >= 100) {
                        e.target.value = "99.9999999999999";
                        setFormData({ ...formData, reliability: "99.9999999999999" });
                      }
                    }}
                    onChange={(e) => {
                      const value = parseFloat(e.target.value);
                      if (!isNaN(value) && value >= 100) {
                        e.target.value = "99.9999999999999";
                        setFormData({ ...formData, reliability: "99.9999999999999" });
                      } else {
                        setFormData({ ...formData, reliability: e.target.value });
                      }
                    }}
                    placeholder="99.999"
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="bg-[#23408d] hover:bg-[#1a3270]">
                  {editingSlice ? "Update" : "Create"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Network Slices List</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Slice Name</TableHead>
                <TableHead>SST</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Latency</TableHead>
                <TableHead>Throughput</TableHead>
                <TableHead>Reliability</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {slices.map((slice) => (
                <TableRow key={slice.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{slice.name}</div>
                      <div className="text-sm text-gray-500">{slice.description}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      {getSSTIcon(slice.sst)}
                      <span>{slice.sst}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={getPriorityColor(slice.priority)}>{slice.priority}</Badge>
                  </TableCell>
                  <TableCell>{slice.latency}ms</TableCell>
                  <TableCell>{slice.throughput} Mbps</TableCell>
                  <TableCell>{slice.reliability}%</TableCell>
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
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button variant="outline" size="sm" onClick={() => handleEdit(slice)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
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
        </CardContent>
      </Card>
    </div>
  )
}
