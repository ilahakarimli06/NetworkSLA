import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts"
import { useDashboardStats } from "@/hooks/useDashboardStats"

export function SliceDistributionChart() {
  const { stats, loading } = useDashboardStats()

  // Use real data if available, otherwise show empty state
  const data = stats ? [
    { 
      name: "eMBB (Enhanced Mobile Broadband)", 
      value: stats.sliceDistribution.eMBB, 
      color: "#0088FE" 
    },
    { 
      name: "URLLC (Ultra-Reliable Low Latency)", 
      value: stats.sliceDistribution.URLLC, 
      color: "#00C49F" 
    },
    { 
      name: "mMTC (Massive Machine Type)", 
      value: stats.sliceDistribution.mMTC, 
      color: "#FFBB28" 
    },
  ].filter(item => item.value > 0) : []

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[300px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-[300px] text-gray-500">
        <p>No slice data available</p>
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          labelLine={false}
          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
          outerRadius={80}
          fill="#8884d8"
          dataKey="value"
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  )
} 