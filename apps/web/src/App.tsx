import { Routes, Route, Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useAppStore } from '@/context/store'
import { api } from '@/services/api'
import { canAccess, firstAllowedRoute } from '@/config/permissions'
import { applyTheme } from '@/config/themes'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { KioskLayout } from '@/components/layout/KioskLayout'
import { LoginPage } from '@/pages/LoginPage'
import { DashboardPage } from '@/pages/admin/DashboardPage'
import { VisitorsPage } from '@/pages/admin/VisitorsPage'
import { PreRegisterPage } from '@/pages/admin/PreRegisterPage'
import { ReportsPage } from '@/pages/admin/ReportsPage'
import { AccessPage } from '@/pages/admin/AccessPage'
import { SettingsPage } from '@/pages/admin/SettingsPage'
import { KioskPage } from '@/pages/kiosk/KioskPage'

function Spinner() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
    </div>
  )
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { currentUser, accessToken } = useAppStore()
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    let active = true
    async function bootstrap() {
      if (!accessToken) {
        setChecking(false)
        return
      }
      // Valida la sesión y carga sedes.
      const [meRes, sitesRes] = await Promise.all([api.me(), api.getSites()])
      if (!active) return
      if (meRes.success && meRes.data) {
        useAppStore.getState().setCurrentUser(meRes.data)
        if (sitesRes.success && sitesRes.data) {
          useAppStore.getState().setSites(sitesRes.data)
          const st = useAppStore.getState()
          if (!st.currentSite) {
            const site = sitesRes.data.find(s => s.id === meRes.data!.siteIds[0]) || sitesRes.data[0]
            if (site) useAppStore.getState().setCurrentSite(site)
          }
        }
      } else {
        useAppStore.getState().logout()
      }
      setChecking(false)
    }
    bootstrap()
    return () => {
      active = false
    }
  }, [accessToken])

  if (!accessToken) return <Navigate to="/login" replace />
  if (checking && !currentUser) return <Spinner />
  if (!currentUser) return <Spinner />
  return <>{children}</>
}

// Protege una sección admin según el rol del usuario; si no tiene acceso,
// lo envía a su primera sección permitida.
function RoleRoute({ route, children }: { route: string; children: React.ReactNode }) {
  const { currentUser } = useAppStore()
  if (currentUser && !canAccess(currentUser.role, route)) {
    return <Navigate to={`/admin/${firstAllowedRoute(currentUser.role)}`} replace />
  }
  return <>{children}</>
}

function KioskProtectedRoute({ children }: { children: React.ReactNode }) {
  const { currentSite, kioskMode } = useAppStore()
  if (!kioskMode) return <Navigate to="/admin" replace />
  if (!currentSite) return <Navigate to="/admin" replace />
  return <>{children}</>
}

export default function App() {
  // Aplica el tema de color de la sede actual (o el por defecto).
  const siteTheme = useAppStore(s => (s.currentSite?.settings as { theme?: string } | undefined)?.theme)
  useEffect(() => { applyTheme(siteTheme) }, [siteTheme])

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<RoleRoute route="dashboard"><DashboardPage /></RoleRoute>} />
        <Route path="visitors" element={<RoleRoute route="visitors"><VisitorsPage /></RoleRoute>} />
        <Route path="preregister" element={<RoleRoute route="preregister"><PreRegisterPage /></RoleRoute>} />
        <Route path="reports" element={<RoleRoute route="reports"><ReportsPage /></RoleRoute>} />
        <Route path="access" element={<RoleRoute route="access"><AccessPage /></RoleRoute>} />
        <Route path="settings" element={<RoleRoute route="settings"><SettingsPage /></RoleRoute>} />
      </Route>

      <Route
        path="/kiosk"
        element={
          <ProtectedRoute>
            <KioskProtectedRoute>
              <KioskLayout />
            </KioskProtectedRoute>
          </ProtectedRoute>
        }
      >
        <Route index element={<KioskPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  )
}
