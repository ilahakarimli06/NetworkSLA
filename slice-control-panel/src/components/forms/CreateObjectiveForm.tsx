"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { NumberInput } from "../ui/number-input"
import { Label } from "../ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select"
import { useToast } from "../ui/use-toast"
import { MetricType } from "../../types/api"
import { getUnitOptions } from "../../lib/metricUtils"

const objectiveSchema = z.object({
  metricName: z.string().min(1, "Metric name is required"),
  targetValue: z.number().min(0, "Target value must be non-negative"),
  unit: z.string().min(1, "Unit is required"),
  measurementInterval: z.string().optional(),
  metricType: z.nativeEnum(MetricType, { required_error: "Metric type is required" }),
})

type ObjectiveFormData = z.infer<typeof objectiveSchema>

interface CreateObjectiveFormProps {
  profileId: string
  objective?: any
  onSuccess: () => void
  onCancel: () => void
}

export function CreateObjectiveForm({ profileId, objective, onSuccess, onCancel }: CreateObjectiveFormProps) {
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ObjectiveFormData>({
    resolver: zodResolver(objectiveSchema),
    defaultValues: objective || {
      measurementInterval: "",
      metricType: undefined,
    },
  })

  const onSubmit = async (data: ObjectiveFormData) => {
    try {
      setLoading(true)

      const payload = {
        ...data,
        slaProfileId: profileId,
      }

      const url = objective ? `/api/sla-objectives/${objective.id}` : `/api/sla-profiles/${profileId}/objectives`
      const method = objective ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      })

      if (!response.ok) throw new Error("Failed to save objective")

      toast({
        title: "Success",
        description: `SLA objective ${objective ? "updated" : "created"} successfully`,
      })

      onSuccess()
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to ${objective ? "update" : "create"} SLA objective`,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="metricName">Metric Name *</Label>
          <Input id="metricName" {...register("metricName")} placeholder="e.g., Latency, Throughput" />
          {errors.metricName && <p className="text-sm text-red-600 mt-1">{errors.metricName.message}</p>}
        </div>

        <div>
          <Label htmlFor="metricType">Metric Type *</Label>
          <Select onValueChange={(value) => {
            setValue("metricType", value as MetricType)
            setValue("unit", "") // Clear unit when metric type changes
          }}>
            <SelectTrigger>
              <SelectValue placeholder="Select metric type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={MetricType.LATENCY}>Latency</SelectItem>
              <SelectItem value={MetricType.JITTER}>Jitter</SelectItem>
              <SelectItem value={MetricType.THROUGHPUT}>Throughput</SelectItem>
              <SelectItem value={MetricType.BANDWIDTH}>Bandwidth</SelectItem>
              <SelectItem value={MetricType.AVAILABILITY}>Availability</SelectItem>
              <SelectItem value={MetricType.RELIABILITY}>Reliability</SelectItem>
              <SelectItem value={MetricType.PACKET_LOSS_RATE}>Packet Loss Rate</SelectItem>
              <SelectItem value={MetricType.CONNECTION_SETUP_TIME}>Connection Setup Time</SelectItem>
            </SelectContent>
          </Select>
          {errors.metricType && <p className="text-sm text-red-600 mt-1">{errors.metricType.message}</p>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="targetValue">Target Value *</Label>
          <NumberInput
            id="targetValue"
            step={0.001}
            value={watch("targetValue")}
            onChange={(value) => setValue("targetValue", value || 0)}
            placeholder="10"
          />
          {errors.targetValue && <p className="text-sm text-red-600 mt-1">{errors.targetValue.message}</p>}
        </div>

        <div>
          <Label htmlFor="unit">Unit *</Label>
          <Select onValueChange={(value) => setValue("unit", value)} disabled={getUnitOptions(watch("metricType") || "").length === 0}>
            <SelectTrigger>
              <SelectValue placeholder="Select unit" />
            </SelectTrigger>
            <SelectContent>
              {getUnitOptions(watch("metricType") || "").map((unit) => (
                <SelectItem key={unit} value={unit}>
                  {unit}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.unit && <p className="text-sm text-red-600 mt-1">{errors.unit.message}</p>}
        </div>
      </div>

      <div>
        <Label htmlFor="measurementInterval">Measurement Interval</Label>
        <Input id="measurementInterval" {...register("measurementInterval")} placeholder="PT1M" />
        {errors.measurementInterval && (
          <p className="text-sm text-red-600 mt-1">{errors.measurementInterval.message}</p>
        )}
      </div>

      <div className="flex justify-end space-x-2 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? "Saving..." : objective ? "Update Objective" : "Create Objective"}
        </Button>
      </div>
    </form>
  )
}
