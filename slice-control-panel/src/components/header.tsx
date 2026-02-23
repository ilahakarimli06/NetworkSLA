"use client"

import { useState, useEffect, useRef } from "react"
import { Bell, Search, Settings, User, Languages, Radio, X, Loader2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useLanguage } from "@/contexts/LanguageContext"
import { useSearch } from "@/contexts/SearchContext"
import { useNavigate } from "react-router-dom"

export function Header() {
  const { t, language, setLanguage } = useLanguage()
  const { searchTerm, setSearchTerm, searchResults, isSearching, performSearch, clearSearch } = useSearch()
  const navigate = useNavigate()
  const [showSearchResults, setShowSearchResults] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)

  // Handle search input change with debouncing
  const handleSearchChange = (value: string) => {
    setSearchTerm(value)
    if (value.trim()) {
      performSearch(value)
      setShowSearchResults(true)
    } else {
      clearSearch()
      setShowSearchResults(false)
    }
  }

  // Handle search result click
  const handleResultClick = (url: string) => {
    navigate(url)
    clearSearch()
    setShowSearchResults(false)
  }

  // Close search results when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSearchResults(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <header className="flex items-center justify-between px-6 py-4 text-white border-b" style={{ backgroundColor: '#2a3f88', borderBottomColor: '#1e2f66' }}>
      {/* Logo and Title */}
      <div className="flex items-center space-x-3">
        <Radio className="h-8 w-8 text-white" />
        <div>
          <h1 className="text-lg font-bold text-white">{t('sidebar.title')}</h1>
          <p className="text-xs text-blue-200">{t('sidebar.subtitle')}</p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center space-x-4">
        {/* Search */}
        <div className="relative hidden md:block" ref={searchRef}>
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-blue-200" />
          <Input
            placeholder={t('header.searchPlaceholder')}
            value={searchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-10 w-64 border-blue-400 text-white placeholder-blue-200 focus:bg-blue-400"
            style={{ backgroundColor: '#3d4f99' }}
          />
          {searchTerm && (
            <button
              onClick={() => handleSearchChange('')}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-blue-200 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          
          {/* Search Results Dropdown */}
          {showSearchResults && (searchTerm || isSearching) && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-96 overflow-y-auto">
              {isSearching ? (
                <div className="p-4 text-center text-gray-500">
                  <Loader2 className="h-4 w-4 animate-spin mx-auto mb-2" />
                  Searching...
                </div>
              ) : searchResults.length > 0 ? (
                <div className="py-2">
                  {searchResults.map((result) => (
                    <button
                      key={result.id}
                      onClick={() => handleResultClick(result.url)}
                      className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-start space-x-3"
                    >
                      <div className="flex-shrink-0 mt-1">
                        {result.type === 'slice' && <div className="w-2 h-2 bg-blue-500 rounded-full" />}
                        {result.type === 'profile' && <div className="w-2 h-2 bg-green-500 rounded-full" />}
                        {result.type === 'objective' && <div className="w-2 h-2 bg-purple-500 rounded-full" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-gray-900 truncate">
                          {result.title}
                        </div>
                        <div className="text-xs text-gray-500 truncate">
                          {result.description}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              ) : searchTerm && !isSearching ? (
                <div className="p-4 text-center text-gray-500">
                  No results found for "{searchTerm}"
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Language Selector */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="inline-flex items-center justify-center h-9 px-3 rounded-md text-white hover:bg-white hover:bg-opacity-20 transition-colors">
              <Languages className="h-5 w-5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-36">
            <DropdownMenuLabel>Language</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              onClick={() => setLanguage('en')}
              className={language === 'en' ? 'bg-blue-50' : ''}
            >
              🇺🇸 {t('language.english')}
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => setLanguage('tr')}
              className={language === 'tr' ? 'bg-blue-50' : ''}
            >
              🇹🇷 {t('language.turkish')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Notifications */}
        <button className="relative inline-flex items-center justify-center h-9 px-3 rounded-md text-white hover:bg-white hover:bg-opacity-20 transition-colors">
          <Bell className="h-5 w-5" />
          <span className="absolute -top-1 -right-1 bg-yellow-500 text-blue-900 text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold">
            3
          </span>
        </button>

        {/* Settings */}
        <button className="inline-flex items-center justify-center h-9 px-3 rounded-md text-white hover:bg-white hover:bg-opacity-20 transition-colors">
          <Settings className="h-5 w-5" />
        </button>

        {/* User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="inline-flex items-center justify-center space-x-2 h-9 px-3 rounded-md text-white hover:bg-white hover:bg-opacity-20 transition-colors">
              <User className="h-5 w-5" />
              <span className="hidden md:inline font-medium">{t('header.administrator')}</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>{t('header.myAccount')}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem>{t('header.profile')}</DropdownMenuItem>
            <DropdownMenuItem>{t('header.settings')}</DropdownMenuItem>
            <DropdownMenuItem>{t('header.support')}</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem>{t('header.signOut')}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
