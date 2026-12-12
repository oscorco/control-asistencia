import { Outlet, Navigate } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { useAppStore } from '@/context/store'

export function AdminLayout() {
  const { kioskMode } = useAppStore()

  // En modo kiosco, las rutas /admin redirigen a la pantalla de kiosco
  // (antes devolvía un <Outlet/> sin layout, dejando las vistas admin sin barra ni cabecera).
  if (kioskMode) {
    return <Navigate to="/kiosk" replace />
  }

  return (
    <div className="min-h-screen bg-surface-50">
      <Sidebar />
      <div className="lg:pl-64 transition-all duration-300">
        <Header />
        <main className="p-4 lg:p-6" id="main-content" role="main">
          <Outlet />
        </main>
      </div>
    </div>
  )
}