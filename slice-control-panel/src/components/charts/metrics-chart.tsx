import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ScatterChart, Scatter } from "recharts"
import { useNetworkSlices } from "@/hooks/useNetworkSlices"

export function MetricsChart() {
  const { data: slices, loading } = useNetworkSlices()

  // Transform slice data for the chart - group by traffic profile and show metrics
  const chartData = slices.map((slice, index) => ({
    id: slice.id,
    name: slice.name,
    latency: slice.latencyRequirementMs,
    throughput: slice.mbrKbps / 1000, // Convert to Mbps
    packetLoss: slice.packetLossRate, // Backend already returns as percentage
    reliability: slice.reliability,
    trafficProfile: slice.trafficProfile,
    status: slice.status,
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
        <p>No metrics data available</p>
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <ScatterChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis 
          dataKey="latency" 
          name="Latency" 
          unit="ms"
          domain={[0, 'dataMax + 5']}
        />
        <YAxis 
          dataKey="throughput" 
          name="Throughput" 
          unit="Mbps"
          domain={[0, 'dataMax + 100']}
        />
        <Tooltip 
          cursor={{ strokeDasharray: '3 3' }}
          content={({ active, payload }) => {
            if (active && payload && payload.length) {
              const data = payload[0].payload
              return (
                <div className="bg-white p-3 border rounded shadow-lg">
                  <p className="font-semibold">{data.name}</p>
                  <p>Latency: {data.latency}ms</p>
                  <p>Throughput: {data.throughput.toFixed(1)}Mbps</p>
                  <p>Reliability: {data.reliability}%</p>
                  <p>Profile: {data.trafficProfile}</p>
                  <p>Status: {data.status}</p>
                </div>
              )
            }
            return null
          }}
        />
        <Scatter 
          dataKey="throughput" 
          fill="#8884d8" 
          name="Network Slices"
        />
      </ScatterChart>
    </ResponsiveContainer>
  )
} 