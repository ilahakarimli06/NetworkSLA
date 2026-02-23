import { useState } from "react"
import { Link, useLocation } from "react-router-dom"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { LayoutDashboard, Network, Shield, Target, Settings, ChevronLeft, Database } from "lucide-react"
import { useLanguage } from "@/contexts/LanguageContext"

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const location = useLocation()
  const { t } = useLanguage()
  
  const getActiveView = () => {
    const path = location.pathname
    if (path === "/dashboard") return "dashboard"
    if (path.startsWith("/slices")) return "slices"
    if (path.startsWith("/profiles")) return "profiles"
    if (path.startsWith("/resource-profiles")) return "resourceProfiles"
    if (path.startsWith("/objectives")) return "objectives"
    if (path.startsWith("/settings")) return "settings"
    return "dashboard"
  }
  
  const activeView = getActiveView()

  const menuItems = [
    {
      id: "dashboard",
      label: t('sidebar.dashboard'),
      icon: LayoutDashboard,
      description: t('sidebar.dashboardDesc'),
    },
    {
      id: "slices",
      label: t('sidebar.networkSlices'),
      icon: Network,
      description: t('sidebar.slicesDesc'),
    },
    {
      id: "profiles",
      label: t('sidebar.slaProfiles'),
      icon: Shield,
      description: t('sidebar.profilesDesc'),
    },
    {
      id: "resourceProfiles",
      label: "Resource Profiles",
      icon: Database,
      description: "Manage network resource profiles",
    },
    {
      id: "objectives",
      label: t('sidebar.slaObjectives'),
      icon: Target,
      description: t('sidebar.objectivesDesc'),
    },
    {
      id: "settings",
      label: t('sidebar.advancedSettings'),
      icon: Settings,
      description: t('sidebar.settingsDesc'),
    },
  ]

  return (
    <TooltipProvider>
      <div
        className={cn(
          "relative flex flex-col bg-white border-r border-gray-200 transition-all duration-300",
          collapsed ? "w-16" : "w-64",
        )}
      >
        {/* Header with only collapse button */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCollapsed(!collapsed)}
            className={cn("h-8 w-8 p-0", collapsed && "mx-auto")}
          >
            <ChevronLeft className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")} />
          </Button>
        </div>

        {/* Navigation */}
        <ScrollArea className="flex-1 px-3 py-4">
          <nav className="space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon
              const isActive = activeView === item.id

              const getRoute = (id: string) => {
                switch (id) {
                  case "dashboard": return "/dashboard"
                  case "slices": return "/slices"
                  case "profiles": return "/profiles"
                  case "resourceProfiles": return "/resource-profiles"
                  case "objectives": return "/objectives"
                  case "settings": return "/settings"
                  default: return "/dashboard"
                }
              }

              const button = (
                <Button
                  key={item.id}
                  variant={isActive ? "default" : "ghost"}
                  className={cn(
                    "w-full justify-start h-10 px-3 transition-all duration-200",
                    collapsed && "px-0 justify-center",
                    isActive 
                      ? "bg-blue-600 text-white hover:bg-blue-700 hover:shadow-md" 
                      : "hover:bg-gray-100 hover:text-blue-900 hover:shadow-sm",
                  )}
                  asChild
                >
                  <Link to={getRoute(item.id)}>
                    <Icon className={cn("h-4 w-4", !collapsed && "mr-3")} />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                </Button>
              )

              if (collapsed) {
                return (
                  <Tooltip key={item.id}>
                    <TooltipTrigger asChild>{button}</TooltipTrigger>
                    <TooltipContent side="right">
                      <div>
                        <p className="font-medium">{item.label}</p>
                        <p className="text-xs text-muted-foreground">{item.description}</p>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                )
              }

              return button
            })}
          </nav>
        </ScrollArea>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200">
          {!collapsed && (
            <div className="text-xs text-gray-500">
              <p>Version 2.1.0</p>
              <p>© 2024 5G Network Solutions</p>
            </div>
          )}
        </div>
      </div>
    </TooltipProvider>
  )
}
