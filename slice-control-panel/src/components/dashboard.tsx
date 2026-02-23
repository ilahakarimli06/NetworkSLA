import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Network, Shield, Target, Activity, TrendingUp, TrendingDown, Clock, AlertTriangle, Wifi, WifiOff, RefreshCw } from "lucide-react"
import { MetricsChart } from "@/components/charts/metrics-chart"
import { SliceDistributionChart } from "@/components/charts/slice-distribution-chart"
import { PerformanceChart } from "@/components/charts/performance-chart"
import { useApiTest } from "@/hooks/useApiTest"
import { useDashboardStats } from "@/hooks/useDashboardStats"
import { useNetworkSlices } from "@/hooks/useNetworkSlices"

// Mock data for fallback
const mockDashboardStats = {
  totalSlices: 24,
  activeSlices: 22,
  criticalSlices: 3,
  avgLatency: 12.5,
  avgThroughput: 850,
  slaCompliance: 98.2,
  totalProfiles: 8,
  totalObjectives: 15,
  sliceDistribution: {
    eMBB: 12,
    URLLC: 8,
    mMTC: 4,
  },
  profileDistribution: {
    highPerformance: 3,
    standard: 4,
    iotOptimized: 1,
  },
  objectiveDistribution: {
    latency: 6,
    throughput: 7,
    reliability: 2,
    other: 1,
  },
}

// Generate real alerts based on slice data
const generateAlerts = (slices: any[]) => {
  const alerts = []
  
  // Check for inactive slices
  const inactiveSlices = slices.filter(slice => slice.status === 'Deactive')
  if (inactiveSlices.length > 0) {
    alerts.push({
      id: 'inactive-slices',
      type: 'warning',
      message: `${inactiveSlices.length} network slice(s) are inactive`,
      time: 'Current',
      severity: 'medium',
    })
  }
  
  // Check for slices with high latency requirements
  const highLatencySlices = slices.filter(slice => slice.latencyRequirementMs > 20)
  if (highLatencySlices.length > 0) {
    alerts.push({
      id: 'high-latency',
      type: 'info',
      message: `${highLatencySlices.length} slice(s) have high latency requirements (>20ms)`,
      time: 'Current',
      severity: 'low',
    })
  }
  
  // Check for slices with low reliability
  const lowReliabilitySlices = slices.filter(slice => slice.reliability < 95)
  if (lowReliabilitySlices.length > 0) {
    alerts.push({
      id: 'low-reliability',
      type: 'error',
      message: `${lowReliabilitySlices.length} slice(s) have low reliability (<95%)`,
      time: 'Current',
      severity: 'high',
    })
  }
  
  return alerts
}

export function Dashboard() {
  const { isConnected, loading: apiLoading, error: apiError, testData } = useApiTest()
  const { stats, loading: statsLoading, error: statsError, refresh } = useDashboardStats()
  const { data: slices, loading: slicesLoading } = useNetworkSlices()
  
  // Only use real data - no fallback to mock data
  const dashboardStats = stats
  
  // Generate real alerts based on slice data
  const recentAlerts = slices ? generateAlerts(slices) : []

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Network Dashboard</h1>
          <p className="text-gray-600 mt-2">Monitor and manage your 5G network slicing infrastructure</p>
        </div>
        <button
          onClick={refresh}
          disabled={statsLoading}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RefreshCw className={`h-4 w-4 ${statsLoading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* API Connection Status */}
      <Card className={`border-l-4 ${isConnected ? 'border-l-green-500' : 'border-l-red-500'}`}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium flex items-center">
            {apiLoading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2" />
            ) : isConnected ? (
              <Wifi className="h-4 w-4 mr-2 text-green-600" />
            ) : (
              <WifiOff className="h-4 w-4 mr-2 text-red-600" />
            )}
            Backend API Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className={`text-lg font-bold ${isConnected ? 'text-green-600' : 'text-red-600'}`}>
            {apiLoading ? 'Connecting...' : isConnected ? 'Connected' : 'Disconnected'}
          </div>
          {apiError && (
            <p className="text-xs text-red-600 mt-1">{apiError}</p>
          )}
          {testData && (
            <p className="text-xs text-gray-500 mt-1">
              Environment: {testData.environment || 'Unknown'}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Dashboard Stats Error */}
      {statsError && (
        <Card className="border-l-4 border-l-red-500">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-red-600">Dashboard Data Error</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-red-600">{statsError}</p>
            <button
              onClick={refresh}
              className="mt-2 text-xs text-blue-600 hover:text-blue-800 underline"
            >
              Try again
            </button>
          </CardContent>
        </Card>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-l-4 border-l-blue-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Slices</CardTitle>
            <Network className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {statsLoading || !dashboardStats ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </div>
            ) : (
              <>
                <div className="text-2xl font-bold">{dashboardStats.totalSlices}</div>
                <p className="text-xs text-muted-foreground">
                  <span className="text-green-600 flex items-center">
                    <TrendingUp className="h-3 w-3 mr-1" />
                    {dashboardStats.totalSlices > 0 ? 'Active' : 'No slices'} network slices
                  </span>
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Slices</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {statsLoading || !dashboardStats ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </div>
            ) : (
              <>
                <div className="text-2xl font-bold">{dashboardStats.activeSlices}</div>
                <p className="text-xs text-muted-foreground">
                  {dashboardStats.totalSlices > 0 
                    ? `${((dashboardStats.activeSlices / dashboardStats.totalSlices) * 100).toFixed(1)}% operational`
                    : 'No slices available'
                  }
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-yellow-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Latency</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {statsLoading || !dashboardStats ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </div>
            ) : (
              <>
                <div className="text-2xl font-bold">{dashboardStats.avgLatency}ms</div>
                <p className="text-xs text-muted-foreground">
                  <span className="text-green-600 flex items-center">
                    <TrendingDown className="h-3 w-3 mr-1" />
                    {dashboardStats.avgLatency > 0 ? 'Real-time data' : 'No data available'}
                  </span>
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">SLA Compliance</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {statsLoading || !dashboardStats ? (
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-full"></div>
              </div>
            ) : (
              <>
                <div className="text-2xl font-bold">{dashboardStats.slaCompliance}%</div>
                <Progress value={dashboardStats.slaCompliance} className="mt-2" />
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts and Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Performance Metrics</CardTitle>
            <CardDescription>Real-time network performance over the last 24 hours</CardDescription>
          </CardHeader>
          <CardContent>
            <PerformanceChart />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Slice Distribution</CardTitle>
            <CardDescription>Distribution by service type</CardDescription>
          </CardHeader>
          <CardContent>
            <SliceDistributionChart />
          </CardContent>
        </Card>
      </div>

      {/* Detailed Analytics */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="slices">Slice Status</TabsTrigger>
          <TabsTrigger value="alerts">Recent Alerts</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Network className="h-5 w-5 mr-2" />
                  Network Slices
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {statsLoading ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="flex justify-between items-center">
                        <div className="h-4 bg-gray-200 rounded w-20 animate-pulse"></div>
                        <div className="h-6 bg-gray-200 rounded w-8 animate-pulse"></div>
                      </div>
                    ))}
                  </div>
                ) : dashboardStats ? (
                  <>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <div>
                          <span className="text-sm font-medium">eMBB Slices</span>
                          <p className="text-xs text-gray-500">Enhanced Mobile Broadband</p>
                        </div>
                        <Badge variant="secondary">{dashboardStats.sliceDistribution.eMBB}</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <div>
                          <span className="text-sm font-medium">URLLC Slices</span>
                          <p className="text-xs text-gray-500">Ultra-Reliable Low Latency Communication</p>
                        </div>
                        <Badge variant="secondary">{dashboardStats.sliceDistribution.URLLC}</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <div>
                          <span className="text-sm font-medium">mMTC Slices</span>
                          <p className="text-xs text-gray-500">Massive Machine Type Communication</p>
                        </div>
                        <Badge variant="secondary">{dashboardStats.sliceDistribution.mMTC}</Badge>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-4 text-gray-500">
                    <p>No data available</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Shield className="h-5 w-5 mr-2" />
                  SLA Profiles
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {statsLoading ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="flex justify-between items-center">
                        <div className="h-4 bg-gray-200 rounded w-24 animate-pulse"></div>
                        <div className="h-6 bg-gray-200 rounded w-8 animate-pulse"></div>
                      </div>
                    ))}
                  </div>
                ) : dashboardStats ? (
                  <>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <div>
                          <span className="text-sm font-medium">High Performance</span>
                          <p className="text-xs text-gray-500">HighPerformance, MissionCritical, LatencySensitive</p>
                        </div>
                        <Badge variant="secondary">{dashboardStats.profileDistribution.highPerformance}</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <div>
                          <span className="text-sm font-medium">Standard</span>
                          <p className="text-xs text-gray-500">Standard, BandwidthIntensive</p>
                        </div>
                        <Badge variant="secondary">{dashboardStats.profileDistribution.standard}</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <div>
                          <span className="text-sm font-medium">IoT Optimized</span>
                          <p className="text-xs text-gray-500">IoTOptimized, MassiveConnectivity, EnergyEfficient</p>
                        </div>
                        <Badge variant="secondary">{dashboardStats.profileDistribution.iotOptimized}</Badge>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-4 text-gray-500">
                    <p>No data available</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Target className="h-5 w-5 mr-2" />
                  SLA Objectives
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {statsLoading ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="flex justify-between items-center">
                        <div className="h-4 bg-gray-200 rounded w-20 animate-pulse"></div>
                        <div className="h-6 bg-gray-200 rounded w-8 animate-pulse"></div>
                      </div>
                    ))}
                  </div>
                ) : dashboardStats ? (
                  <>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <div>
                          <span className="text-sm font-medium">Latency Metrics</span>
                          <p className="text-xs text-gray-500">Latency, delay, response time</p>
                        </div>
                        <Badge variant="destructive">{dashboardStats.objectiveDistribution.latency}</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <div>
                          <span className="text-sm font-medium">Throughput Metrics</span>
                          <p className="text-xs text-gray-500">Bandwidth, rate, data transfer</p>
                        </div>
                        <Badge variant="outline">{dashboardStats.objectiveDistribution.throughput}</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <div>
                          <span className="text-sm font-medium">Reliability Metrics</span>
                          <p className="text-xs text-gray-500">Availability, uptime, success rate</p>
                        </div>
                        <Badge variant="secondary">{dashboardStats.objectiveDistribution.reliability}</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <div>
                          <span className="text-sm font-medium">Other Metrics</span>
                          <p className="text-xs text-gray-500">Other performance indicators</p>
                        </div>
                        <Badge variant="outline">{dashboardStats.objectiveDistribution.other}</Badge>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-4 text-gray-500">
                    <p>No data available</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="slices" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Active Network Slices</CardTitle>
              <CardDescription>Current status of all network slices</CardDescription>
            </CardHeader>
            <CardContent>
              <MetricsChart />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="alerts" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Alerts</CardTitle>
              <CardDescription>Latest system notifications and alerts</CardDescription>
            </CardHeader>
            <CardContent>
              {slicesLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-start space-x-3 p-3 rounded-lg border">
                      <div className="h-5 w-5 bg-gray-200 rounded animate-pulse"></div>
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-gray-200 rounded w-3/4 animate-pulse"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/4 animate-pulse"></div>
                      </div>
                      <div className="h-6 bg-gray-200 rounded w-16 animate-pulse"></div>
                    </div>
                  ))}
                </div>
              ) : recentAlerts.length > 0 ? (
                <div className="space-y-4">
                  {recentAlerts.map((alert: any) => (
                    <div key={alert.id} className="flex items-start space-x-3 p-3 rounded-lg border">
                      <div className="flex-shrink-0">
                        {alert.type === "error" && <AlertTriangle className="h-5 w-5 text-red-500" />}
                        {alert.type === "warning" && <AlertTriangle className="h-5 w-5 text-yellow-500" />}
                        {alert.type === "info" && <Activity className="h-5 w-5 text-blue-500" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">{alert.message}</p>
                        <p className="text-xs text-gray-500">{alert.time}</p>
                      </div>
                      <Badge
                        variant={
                          alert.severity === "high"
                            ? "destructive"
                            : alert.severity === "medium"
                              ? "outline"
                              : "secondary"
                        }
                      >
                        {alert.severity}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Activity className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No alerts at this time</p>
                  <p className="text-sm">All systems are operating normally</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
