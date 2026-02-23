"use client"

import type React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Bell, Search, Settings, User, Menu, Shield, Zap, Activity } from "lucide-react"

interface HeaderProps {
  onMenuToggle?: () => void
}

export function Header({ onMenuToggle }: HeaderProps) {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center">
        <div className="mr-4 hidden md:flex">
          <div className="mr-6 flex items-center space-x-2">
            <Shield className="h-6 w-6 text-blue-600" />
            <span className="hidden font-bold sm:inline-block">
              Network Slicing Control Panel
            </span>
          </div>
        </div>
        
        <Button
          variant="ghost"
          className="mr-2 px-0 text-base hover:bg-transparent focus-visible:bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 md:hidden"
          onClick={onMenuToggle}
        >
          <Menu className="h-6 w-6" />
          <span className="sr-only">Toggle Menu</span>
        </Button>

        <div className="flex flex-1 items-center justify-between space-x-2 md:justify-end">
          <div className="w-full flex-1 md:w-auto md:flex-none">
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search slices, profiles..."
                className="pl-8 md:w-[300px] lg:w-[400px]"
              />
            </div>
          </div>
          
          <nav className="flex items-center space-x-2">
            {/* Status Indicators */}
            <div className="hidden lg:flex items-center space-x-2 mr-4">
              <Badge variant="outline" className="text-green-600 border-green-200">
                <Zap className="w-3 h-3 mr-1" />
                12 Active
              </Badge>
              <Badge variant="outline" className="text-orange-600 border-orange-200">
                <Activity className="w-3 h-3 mr-1" />
                3 Maintenance
              </Badge>
            </div>

            {/* Notifications */}
            <Button variant="ghost" size="sm" className="relative">
              <Bell className="h-4 w-4" />
              <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-red-600 text-[10px] text-white flex items-center justify-center">
                3
              </span>
              <span className="sr-only">Notifications</span>
            </Button>

            {/* Settings */}
            <Button variant="ghost" size="sm">
              <Settings className="h-4 w-4" />
              <span className="sr-only">Settings</span>
            </Button>

            {/* User Profile */}
            <Button variant="ghost" size="sm">
              <User className="h-4 w-4" />
              <span className="sr-only">User Profile</span>
            </Button>
          </nav>
        </div>
      </div>
    </header>
  )
}

export default Header 