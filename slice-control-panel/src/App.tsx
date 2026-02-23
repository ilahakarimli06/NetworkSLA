import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom"
import { Toaster } from "@/components/ui/toaster"
import { ThemeProvider } from "@/components/theme-provider"
import { LanguageProvider } from "@/contexts/LanguageContext"
import { SearchProvider } from "@/contexts/SearchContext"
import { Sidebar } from "@/components/sidebar"
import { Header } from "@/components/header"
import { Dashboard } from "@/components/dashboard"
import { SlicesListPage } from "@/pages/SlicesListPage"
import SliceDetailPage from "@/pages/SliceDetailPage"
import CreateSlicePage from "@/pages/CreateSlicePage"
import EditSlicePage from "@/pages/EditSlicePage"
import { SLAProfiles } from "@/features/sla-profiles"
import { SLAObjectives } from "@/components/sla-objectives"
import { AdvancedSettings } from "@/components/advanced-settings"
import ResourceProfilesListPage from "@/pages/ResourceProfilesListPage"
import CreateResourceProfilePage from "@/pages/CreateResourceProfilePage"
import EditResourceProfilePage from "@/pages/EditResourceProfilePage"
import ResourceProfileDetailPage from "@/pages/ResourceProfileDetailPage"
import "./App.css"

function App() {
  return (
    <ThemeProvider defaultTheme="light" storageKey="5g-ui-theme">
      <LanguageProvider>
        <SearchProvider>
          <Router>
            <div className="h-screen flex overflow-hidden bg-background">
              <Sidebar />
              <div className="flex-1 flex flex-col overflow-hidden">
                <Header />
                <div className="flex-1 overflow-hidden">
                  <main className="h-full overflow-y-auto overflow-x-hidden p-6 bg-gray-50/50">
                    <Routes>
                      <Route path="/" element={<Navigate to="/dashboard" replace />} />
                      <Route path="/dashboard" element={<Dashboard />} />
                      <Route path="/slices" element={<SlicesListPage />} />
                      <Route path="/slices/create" element={<CreateSlicePage />} />
                      <Route path="/slices/:id" element={<SliceDetailPage />} />
                      <Route path="/slices/:id/edit" element={<EditSlicePage />} />
                      <Route path="/profiles" element={<SLAProfiles />} />
                      <Route path="/resource-profiles" element={<ResourceProfilesListPage />} />
                      <Route path="/resource-profiles/create" element={<CreateResourceProfilePage />} />
                      <Route path="/resource-profiles/:id" element={<ResourceProfileDetailPage />} />
                      <Route path="/resource-profiles/:id/edit" element={<EditResourceProfilePage />} />
                      <Route path="/objectives" element={<SLAObjectives />} />
                      <Route path="/settings" element={<AdvancedSettings />} />
                    </Routes>
                  </main>
                </div>
              </div>
            </div>
            <Toaster />
          </Router>
        </SearchProvider>
      </LanguageProvider>
    </ThemeProvider>
  )
}

export default App
