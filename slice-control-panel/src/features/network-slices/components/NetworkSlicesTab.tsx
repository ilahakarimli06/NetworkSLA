"use client"

import type React from "react"
import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Edit, Trash2, Smartphone, Zap, Wifi, AlertTriangle, CheckCircle, Clock } from "lucide-react"

interface NetworkSlice {
  id: string
  name: string
  description: string
  sst: "eMBB" | "URLLC" | "mMTC"
  priority: "Critical" | "High" | "Medium" | "Low"
  bandwidth: number
  latency: number
  reliability: number
  status: "Active" | "Inactive" | "Maintenance"
  createdAt: string
  usageCount: number
}

const mockSlices: NetworkSlice[] = [
  {
    id: "1",
    name: "Emergency Services Slice",
    description: "Ultra-reliable slice for emergency communications",
    sst: "URLLC",
    priority: "Critical",
    bandwidth: 100,
    latency: 1,
    reliability: 99.999,
    status: "Active",
    createdAt: "2024-01-15",
    usageCount: 25,
  },
  {
    id: "2",
    name: "Video Streaming Slice",
    description: "High bandwidth slice for video content delivery",
    sst: "eMBB",
    priority: "High",
    bandwidth: 1000,
    latency: 20,
    reliability: 99.9,
    status: "Active",
    createdAt: "2024-01-10",
    usageCount: 150,
  },
  {
    id: "3",
    name: "IoT Sensors Slice",
    description: "Massive connectivity for IoT device management",
    sst: "mMTC",
    priority: "Medium",
    bandwidth: 10,
    latency: 100,
    reliability: 99.5,
    status: "Maintenance",
    createdAt: "2024-01-05",
    usageCount: 500,
  },
]

export default function NetworkSlicesTab() {
  const [slices, setSlices] = useState<NetworkSlice[]>(mockSlices)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingSlice, setEditingSlice] = useState<NetworkSlice | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    sst: "",
    priority: "",
    bandwidth: "",
    latency: "",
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
        return <AlertTriangle className="h-4 w-4" />
    }
  }

  const getSSTColor = (sst: string) => {
    switch (sst) {
      case "eMBB":
        return "bg-blue-100 text-blue-800 border-blue-200"
      case "URLLC":
        return "bg-red-100 text-red-800 border-red-200"
      case "mMTC":
        return "bg-green-100 text-green-800 border-green-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "Active":
        return <CheckCircle className="h-4 w-4" />
      case "Inactive":
        return <Clock className="h-4 w-4" />
      case "Maintenance":
        return <AlertTriangle className="h-4 w-4" />
      default:
        return <AlertTriangle className="h-4 w-4" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Active":
        return "bg-green-100 text-green-800 border-green-200"
      case "Inactive":
        return "bg-orange-100 text-orange-800 border-orange-200"
      case "Maintenance":
        return "bg-red-100 text-red-800 border-red-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    const newSlice: NetworkSlice = {
      id: editingSlice?.id || Date.now().toString(),
      name: formData.name,
      description: formData.description,
      sst: formData.sst as "eMBB" | "URLLC" | "mMTC",
      priority: formData.priority as "Critical" | "High" | "Medium" | "Low",
      bandwidth: Number.parseInt(formData.bandwidth),
      latency: Number.parseInt(formData.latency),
      reliability: Number.parseFloat(formData.reliability),
      status: "Active",
      createdAt: editingSlice?.createdAt || new Date().toISOString().split("T")[0],
      usageCount: editingSlice?.usageCount || 0,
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
      priority: "",
      bandwidth: "",
      latency: "",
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
      priority: slice.priority,
      bandwidth: slice.bandwidth.toString(),
      latency: slice.latency.toString(),
      reliability: slice.reliability.toString(),
    })
    setIsCreateDialogOpen(true)
  }

  const handleDelete = (id: string) => {
    setSlices(slices.filter((slice) => slice.id !== id))
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <div>
            <CardTitle className="text-2xl font-bold">Network Slices</CardTitle>
            <p className="text-muted-foreground">
              Manage network slices and their configurations
            </p>
          </div>
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Slice
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>
                  {editingSlice ? "Edit Network Slice" : "Create New Network Slice"}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter slice name"
                    required
                  />
                </div>
                <div className="space-y-2">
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
                  <div className="space-y-2">
                    <Label htmlFor="sst">Service & Slice Type (SST)</Label>
                    <Select value={formData.sst} onValueChange={(value) => setFormData({ ...formData, sst: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select SST" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="eMBB">eMBB - Enhanced Mobile Broadband</SelectItem>
                        <SelectItem value="URLLC">URLLC - Ultra Reliable Low Latency</SelectItem>
                        <SelectItem value="mMTC">mMTC - Massive Machine Type Communication</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="priority">Priority</Label>
                    <Select value={formData.priority} onValueChange={(value) => setFormData({ ...formData, priority: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select priority" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Critical">Critical</SelectItem>
                        <SelectItem value="High">High</SelectItem>
                        <SelectItem value="Medium">Medium</SelectItem>
                        <SelectItem value="Low">Low</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="bandwidth">Bandwidth (Mbps)</Label>
                    <Input
                      id="bandwidth"
                      type="number"
                      value={formData.bandwidth}
                      onChange={(e) => setFormData({ ...formData, bandwidth: e.target.value })}
                      placeholder="100"
                      required
                    />
                  </div>
                  <div className="space-y-2">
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
                  <div className="space-y-2">
                    <Label htmlFor="reliability">Reliability (%)</Label>
                    <Input
                      id="reliability"
                      type="number"
                      step="0.001"
                      value={formData.reliability}
                      onChange={(e) => setFormData({ ...formData, reliability: e.target.value })}
                      placeholder="99.999"
                      required
                    />
                  </div>
                </div>
                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">
                    {editingSlice ? "Update" : "Create"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name & Description</TableHead>
                <TableHead>SST</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Performance</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Usage</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {slices.map((slice) => (
                <TableRow key={slice.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{slice.name}</div>
                      <div className="text-sm text-gray-500">{slice.description}</div>
                      <div className="text-xs text-gray-400 mt-1">Created: {slice.createdAt}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={getSSTColor(slice.sst)}>
                      <div className="flex items-center space-x-1">
                        {getSSTIcon(slice.sst)}
                        <span>{slice.sst}</span>
                      </div>
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{slice.priority}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm space-y-1">
                      <div>BW: {slice.bandwidth} Mbps</div>
                      <div>Latency: {slice.latency}ms</div>
                      <div>Reliability: {slice.reliability}%</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={getStatusColor(slice.status)}>
                      <div className="flex items-center space-x-1">
                        {getStatusIcon(slice.status)}
                        <span>{slice.status}</span>
                      </div>
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="text-center">
                      <div className="text-lg font-semibold">{slice.usageCount}</div>
                      <div className="text-xs text-gray-500">connections</div>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end space-x-2">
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
              {slices.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                    No network slices found. Create your first slice to get started.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
} 