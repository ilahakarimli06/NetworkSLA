import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts"
import { useNetworkSlices } from "@/hooks/useNetworkSlices"

export function PerformanceChart() {
  const { data: slices, loading } = useNetworkSlices()

  // Transform slice data for the chart
  const chartData = slices.slice(0, 6).map((slice, index) => ({
    name: slice.name,
    latency: slice.latencyRequirementMs,
    throughput: slice.mbrKbps / 1000, // Convert to Mbps for better readability
    reliability: slice.reliability,
    packetLoss: slice.packetLossRate, // Backend already returns as percentage
  }))

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[300px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (chartData.length === 0) {
    return (
      <div className="flex items-center justify-center h-[300px] text-gray-500">
        <p>No performance data available</p>
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} />
        <YAxis />
        <Tooltip />
        <Bar 
          dataKey="latency" 
          fill="#8884d8" 
          name="Latency (ms)"
        />
        <Bar 
          dataKey="throughput" 
          fill="#82ca9d" 
          name="Throughput (Mbps)"
        />
        <Bar 
          dataKey="reliability" 
          fill="#ffc658" 
          name="Reliability (%)"
        />
      </BarChart>
    </ResponsiveContainer>
  )
} 