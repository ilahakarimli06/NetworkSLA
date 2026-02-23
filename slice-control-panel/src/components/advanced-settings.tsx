"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card"
import { Button } from "./ui/button"
import { Input } from "./ui/input"
import { Label } from "./ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select"
import { Switch } from "./ui/switch"
import { Slider } from "./ui/slider"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs"
import { Separator } from "./ui/separator"
import { useToast } from "./ui/use-toast"
import { Shield, Cpu, Database, Network, Bell, Save, RotateCcw, AlertTriangle, Info } from "lucide-react"

interface SystemSettings {
  isolation: {
    defaultType: string
    enableHardIsolation: boolean
    resourceAllocation: number[]
  }
  scheduling: {
    algorithm: string
    priorityWeights: {
      critical: number[]
      high: number[]
      normal: number[]
    }
    enablePreemption: boolean
  }
  charging: {
    defaultModel: string
    enableRealTimeBilling: boolean
    billingInterval: number
  }
  security: {
    enableEncryption: boolean
    authenticationMethod: string
    sessionTimeout: number
  }
  notifications: {
    enableEmailAlerts: boolean
    enableSmsAlerts: boolean
    alertLevels: string[]
  }
}

const defaultSettings: SystemSettings = {
  isolation: {
    defaultType: "soft",
    enableHardIsolation: true,
    resourceAllocation: [70],
  },
  scheduling: {
    algorithm: "proportional-fair",
    priorityWeights: {
      critical: [90],
      high: [70],
      normal: [50],
    },
    enablePreemption: true,
  },
  charging: {
    defaultModel: "volume-based",
    enableRealTimeBilling: false,
    billingInterval: 3600,
  },
  security: {
    enableEncryption: true,
    authenticationMethod: "oauth2",
    sessionTimeout: 3600,
  },
  notifications: {
    enableEmailAlerts: true,
    enableSmsAlerts: false,
    alertLevels: ["critical", "high"],
  },
}

export function AdvancedSettings() {
  const [settings, setSettings] = useState<SystemSettings>(defaultSettings)
  const [hasChanges, setHasChanges] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()

  const updateSettings = (section: keyof SystemSettings, updates: any) => {
    setSettings(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        ...updates,
      },
    }))
    setHasChanges(true)
  }

  const handleSave = async () => {
    setIsLoading(true)
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000))
      setHasChanges(false)
      toast({
        title: "Settings Saved",
        description: "Advanced settings have been successfully updated.",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save settings. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleReset = () => {
    setSettings(defaultSettings)
    setHasChanges(true)
    toast({
      title: "Settings Reset",
      description: "All settings have been reset to default values.",
    })
  }

  return (
    <>
      {/* Page Header */}
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Advanced Settings</h1>
          <p className="text-gray-600 mt-2">
            Configure system-wide parameters for network slicing infrastructure
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleReset}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset to Defaults
          </Button>
          <Button 
            onClick={handleSave} 
            disabled={!hasChanges || isLoading}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Save className="h-4 w-4 mr-2" />
            {isLoading ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>

      {/* Status Banner */}
      {hasChanges && (
        <Card className="border-yellow-200 bg-yellow-50 mb-6">
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5 text-yellow-600" />
              <span className="text-yellow-800">
                You have unsaved changes. Don't forget to save your configuration.
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="isolation">
        <TabsList className="grid w-full grid-cols-5 mb-6">
          <TabsTrigger value="isolation">Isolation</TabsTrigger>
          <TabsTrigger value="scheduling">Scheduling</TabsTrigger>
          <TabsTrigger value="charging">Charging</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
        </TabsList>

        {/* Isolation Settings */}
        <TabsContent value="isolation">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Shield className="h-5 w-5 mr-2" />
                Resource Isolation Configuration
              </CardTitle>
              <CardDescription>
                Configure how network resources are isolated between slices
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="defaultIsolationType">Default Isolation Type</Label>
                  <Select
                    value={settings.isolation.defaultType}
                    onValueChange={(value) => updateSettings("isolation", { defaultType: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="soft">Soft Isolation - Shared resources with QoS</SelectItem>
                      <SelectItem value="hard">Hard Isolation - Dedicated resources</SelectItem>
                      <SelectItem value="hybrid">Hybrid - Mixed approach</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="enableHardIsolation"
                    checked={settings.isolation.enableHardIsolation}
                    onCheckedChange={(checked) => updateSettings("isolation", { enableHardIsolation: checked })}
                  />
                  <Label htmlFor="enableHardIsolation">Enable Hard Isolation Support</Label>
                </div>
              </div>

              <div>
                <Label>Default Resource Allocation: {settings.isolation.resourceAllocation[0]}%</Label>
                <Slider
                  value={settings.isolation.resourceAllocation}
                  onValueChange={(value) => updateSettings("isolation", { resourceAllocation: value })}
                  max={100}
                  min={10}
                  step={5}
                  className="mt-2"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>10%</span>
                  <span>100%</span>
                </div>
              </div>

              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="flex items-start space-x-2">
                  <Info className="h-5 w-5 text-blue-600 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-blue-900">Isolation Types</h4>
                    <ul className="text-sm text-blue-800 mt-1 space-y-1">
                      <li>• <strong>Soft:</strong> Resources shared with QoS guarantees</li>
                      <li>• <strong>Hard:</strong> Dedicated physical resources per slice</li>
                      <li>• <strong>Hybrid:</strong> Combination based on slice requirements</li>
                    </ul>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Scheduling Settings */}
        <TabsContent value="scheduling">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Cpu className="h-5 w-5 mr-2" />
                Scheduler Configuration
              </CardTitle>
              <CardDescription>
                Configure resource scheduling algorithms and priority weights
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="schedulingAlgorithm">Scheduling Algorithm</Label>
                  <Select
                    value={settings.scheduling.algorithm}
                    onValueChange={(value) => updateSettings("scheduling", { algorithm: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="proportional-fair">Proportional Fair</SelectItem>
                      <SelectItem value="round-robin">Round Robin</SelectItem>
                      <SelectItem value="max-throughput">Max Throughput</SelectItem>
                      <SelectItem value="priority-based">Priority Based</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="enablePreemption"
                    checked={settings.scheduling.enablePreemption}
                    onCheckedChange={(checked) => updateSettings("scheduling", { enablePreemption: checked })}
                  />
                  <Label htmlFor="enablePreemption">Enable Resource Preemption</Label>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-medium">Priority Weights</h4>
                
                <div>
                  <Label>Critical Priority: {settings.scheduling.priorityWeights.critical[0]}%</Label>
                  <Slider
                    value={settings.scheduling.priorityWeights.critical}
                    onValueChange={(value) => updateSettings("scheduling", { 
                      priorityWeights: { ...settings.scheduling.priorityWeights, critical: value }
                    })}
                    max={100}
                    min={50}
                    step={5}
                    className="mt-2"
                  />
                </div>

                <div>
                  <Label>High Priority: {settings.scheduling.priorityWeights.high[0]}%</Label>
                  <Slider
                    value={settings.scheduling.priorityWeights.high}
                    onValueChange={(value) => updateSettings("scheduling", { 
                      priorityWeights: { ...settings.scheduling.priorityWeights, high: value }
                    })}
                    max={90}
                    min={30}
                    step={5}
                    className="mt-2"
                  />
                </div>

                <div>
                  <Label>Normal Priority: {settings.scheduling.priorityWeights.normal[0]}%</Label>
                  <Slider
                    value={settings.scheduling.priorityWeights.normal}
                    onValueChange={(value) => updateSettings("scheduling", { 
                      priorityWeights: { ...settings.scheduling.priorityWeights, normal: value }
                    })}
                    max={70}
                    min={10}
                    step={5}
                    className="mt-2"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Charging Settings */}
        <TabsContent value="charging">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Database className="h-5 w-5 mr-2" />
                Charging & Billing Configuration
              </CardTitle>
              <CardDescription>
                Configure charging models and billing parameters
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="chargingModel">Default Charging Model</Label>
                  <Select
                    value={settings.charging.defaultModel}
                    onValueChange={(value) => updateSettings("charging", { defaultModel: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="volume-based">Volume-based - Per GB</SelectItem>
                      <SelectItem value="time-based">Time-based - Per hour</SelectItem>
                      <SelectItem value="event-based">Event-based - Per transaction</SelectItem>
                      <SelectItem value="flat-rate">Flat Rate - Monthly fee</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="enableRealTimeBilling"
                    checked={settings.charging.enableRealTimeBilling}
                    onCheckedChange={(checked) => updateSettings("charging", { enableRealTimeBilling: checked })}
                  />
                  <Label htmlFor="enableRealTimeBilling">Enable Real-time Billing</Label>
                </div>
              </div>

              <div>
                <Label htmlFor="billingInterval">Billing Interval (seconds)</Label>
                <Input
                  id="billingInterval"
                  type="number"
                  value={settings.charging.billingInterval}
                  onChange={(e) => updateSettings("charging", { billingInterval: Number.parseInt(e.target.value) })}
                  min={60}
                  max={86400}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Current: {Math.floor(settings.charging.billingInterval / 60)} minutes
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>


        {/* Security Settings */}
        <TabsContent value="security">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Shield className="h-5 w-5 mr-2" />
                Security Configuration
              </CardTitle>
              <CardDescription>
                Configure security and authentication settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="enableEncryption"
                    checked={settings.security.enableEncryption}
                    onCheckedChange={(checked) => updateSettings("security", { enableEncryption: checked })}
                  />
                  <Label htmlFor="enableEncryption">Enable End-to-End Encryption</Label>
                </div>
                <div>
                  <Label htmlFor="authMethod">Authentication Method</Label>
                  <Select
                    value={settings.security.authenticationMethod}
                    onValueChange={(value) => updateSettings("security", { authenticationMethod: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="oauth2">OAuth 2.0</SelectItem>
                      <SelectItem value="saml">SAML 2.0</SelectItem>
                      <SelectItem value="ldap">LDAP</SelectItem>
                      <SelectItem value="local">Local Authentication</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="sessionTimeout">Session Timeout (seconds)</Label>
                <Input
                  id="sessionTimeout"
                  type="number"
                  value={settings.security.sessionTimeout}
                  onChange={(e) => updateSettings("security", { sessionTimeout: Number.parseInt(e.target.value) })}
                  min={300}
                  max={86400}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Current: {Math.floor(settings.security.sessionTimeout / 60)} minutes
                </p>
              </div>

              <div className="bg-red-50 p-4 rounded-lg">
                <div className="flex items-start space-x-2">
                  <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-red-900">Security Notice</h4>
                    <p className="text-sm text-red-800 mt-1">
                      Changes to security settings will require all users to re-authenticate.
                      Ensure proper coordination before applying changes.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications Settings */}
        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Bell className="h-5 w-5 mr-2" />
                Notification Configuration
              </CardTitle>
              <CardDescription>
                Configure alert notifications and delivery methods
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="enableEmailAlerts"
                    checked={settings.notifications.enableEmailAlerts}
                    onCheckedChange={(checked) => updateSettings("notifications", { enableEmailAlerts: checked })}
                  />
                  <Label htmlFor="enableEmailAlerts">Enable Email Alerts</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="enableSmsAlerts"
                    checked={settings.notifications.enableSmsAlerts}
                    onCheckedChange={(checked) => updateSettings("notifications", { enableSmsAlerts: checked })}
                  />
                  <Label htmlFor="enableSmsAlerts">Enable SMS Alerts</Label>
                </div>
              </div>

              <div>
                <Label>Alert Levels</Label>
                <div className="grid grid-cols-2 gap-4 mt-2">
                  {["critical", "high", "medium", "low"].map((level) => (
                    <div key={level} className="flex items-center space-x-2">
                      <Switch
                        id={`alert-${level}`}
                        checked={settings.notifications.alertLevels.includes(level)}
                        onCheckedChange={(checked) => {
                          const newLevels = checked
                            ? [...settings.notifications.alertLevels, level]
                            : settings.notifications.alertLevels.filter(l => l !== level)
                          updateSettings("notifications", { alertLevels: newLevels })
                        }}
                      />
                      <Label htmlFor={`alert-${level}`} className="capitalize">
                        {level}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </>
  )
}
