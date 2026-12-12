import { Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import { useAppStore } from '@/context/store'
import { api } from '@/services/api'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { KioskLayout } from '@/components/layout/KioskLayout'
import { DashboardPage } from '@/pages/admin/DashboardPage'
import { VisitorsPage } from '@/pages/admin/VisitorsPage'
import { PreRegisterPage } from '@/pages/admin/PreRegisterPage'
import { ReportsPage } from '@/pages/admin/ReportsPage'
import { AccessPage } from '@/pages/admin/AccessPage'
import { SettingsPage } from '@/pages/admin/SettingsPage'
import { KioskPage } from '@/pages/kiosk/KioskPage'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useAppStore()

  useEffect(() => {
    if (!currentUser) {
      api.getUsers().then(res => {
        if (res.success && res.data && res.data.length > 0) {
          useAppStore.getState().setCurrentUser(res.data[0])
          if (res.data[0].siteIds[0]) {
            api.getSites().then(sitesRes => {
              if (sitesRes.success && sitesRes.data) {
                const site = sitesRes.data.find(s => s.id === res.data[0].siteIds[0])
                if (site) useAppStore.getState().setCurrentSite(site)
              }
            })
          }
        }
      })
      api.getSites().then(res => {
        if (res.success && res.data) {
          useAppStore.getState().setSites(res.data)
        }
      })
    }
  }, [])

  if (!currentUser) {
    return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" /></div>
  }

  return <>{children}</>
}

function KioskProtectedRoute({ children }: { children: React.ReactNode }) {
  const { currentSite, kioskMode } = useAppStore()

  if (!kioskMode) {
    return <Navigate to="/admin" replace />
  }

  if (!currentSite) {
    return <Navigate to="/admin" replace />
  }

  return <>{children}</>
}

export default function App() {
  return (
    <ProtectedRoute>
      <Routes>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="visitors" element={<VisitorsPage />} />
          <Route path="preregister" element={<PreRegisterPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="access" element={<AccessPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="/kiosk" element={<KioskProtectedRoute><KioskLayout /></KioskProtectedRoute>}>
          <Route index element={<KioskPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </ProtectedRoute>
  )
}