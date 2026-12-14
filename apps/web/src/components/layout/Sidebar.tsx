import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  BarChart3,
  Settings,
  Shield,
  LogOut,
  X,
  Building2,
} from 'lucide-react'
import { useAppStore } from '@/context/store'
import { canAccess, canUseKiosk } from '@/config/permissions'
import { cn } from '@/utils/cn'
import { Button } from '@/components/ui/Button'

const navigation = [
  { name: 'Dashboard', href: '/admin', key: 'dashboard', icon: LayoutDashboard },
  { name: 'Visitantes', href: '/admin/visitors', key: 'visitors', icon: Users },
  { name: 'Pre-registros', href: '/admin/preregister', key: 'preregister', icon: ClipboardList },
  { name: 'Reportes', href: '/admin/reports', key: 'reports', icon: BarChart3 },
  { name: 'Control Accesos', href: '/admin/access', key: 'access', icon: Shield },
  { name: 'Configuración', href: '/admin/settings', key: 'settings', icon: Settings },
]

export function Sidebar() {
  const { sidebarOpen, toggleSidebar, setSidebarOpen, currentUser, currentSite, sites, setCurrentSite, kioskMode, setKioskMode, logout } = useAppStore()
  const location = useLocation()
  const navigate = useNavigate()

  // Solo las secciones permitidas para el rol del usuario.
  const visibleNavigation = navigation.filter((item) => canAccess(currentUser?.role, item.key))
  const showKiosk = canUseKiosk(currentUser?.role)

  // En móvil el sidebar es un drawer: ciérralo al navegar o cambiar de sede.
  const closeOnMobile = () => setSidebarOpen(false)

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const handleSiteChange = (siteId: string) => {
    const site = sites.find(s => s.id === siteId)
    if (site) setCurrentSite(site)
    closeOnMobile()
  }

  return (
    <>
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-30 w-64 bg-white border-r border-surface-200 transform transition-transform duration-300 ease-in-out flex flex-col',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
        aria-label="Navegación principal"
      >
        <div className="flex items-center justify-between h-16 px-4 border-b border-surface-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <Building2 className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            <span className="font-display font-bold text-lg text-surface-900">VisitApp</span>
          </div>
          <Button variant="ghost" size="sm" onClick={toggleSidebar} className="lg:hidden" aria-label="Cerrar menú">
            <X className="w-5 h-5" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-1">
          <nav aria-label="Navegación principal">
            <ul className="space-y-1" role="list">
              {visibleNavigation.map((item) => {
                const isActive = location.pathname === item.href || location.pathname.startsWith(item.href + '/')
                return (
                  <li key={item.name}>
                    <NavLink
                      to={item.href}
                      onClick={closeOnMobile}
                      className={cn(
                        'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-primary-50 text-primary-700'
                          : 'text-surface-600 hover:bg-surface-100 hover:text-surface-900'
                      )}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      <item.icon className={cn('w-5 h-5 flex-shrink-0', isActive ? 'text-primary-600' : 'text-surface-400')} aria-hidden="true" />
                      {item.name}
                    </NavLink>
                  </li>
                )
              })}
            </ul>
          </nav>

          {sites.length > 1 && (
            <div className="mt-6 pt-6 border-t border-surface-200">
              <h3 className="px-3 text-xs font-semibold text-surface-400 uppercase tracking-wider mb-3">
                Sedes
              </h3>
              <ul className="space-y-1" role="list">
                {sites.map((site) => (
                  <li key={site.id}>
                    <button
                      onClick={() => handleSiteChange(site.id)}
                      className={cn(
                        'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left',
                        currentSite?.id === site.id
                          ? 'bg-primary-50 text-primary-700'
                          : 'text-surface-600 hover:bg-surface-100 hover:text-surface-900'
                      )}
                      aria-current={currentSite?.id === site.id ? 'true' : undefined}
                    >
                      <Building2 className={cn('w-5 h-5 flex-shrink-0', currentSite?.id === site.id ? 'text-primary-600' : 'text-surface-400')} aria-hidden="true" />
                      <span className="truncate">{site.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {showKiosk && (
            <div className="mt-6 pt-6 border-t border-surface-200">
              <button
                onClick={() => { setKioskMode(!kioskMode); closeOnMobile() }}
                className={cn(
                  'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                  kioskMode
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-surface-600 hover:bg-surface-100 hover:text-surface-900'
                )}
              >
                <LayoutDashboard className={cn('w-5 h-5 flex-shrink-0', kioskMode ? 'text-primary-600' : 'text-surface-400')} aria-hidden="true" />
                <span>{kioskMode ? 'Modo Admin' : 'Modo Kiosco'}</span>
              </button>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-surface-200">
          <Button variant="ghost" fullWidth onClick={handleLogout} className="justify-start text-surface-600 hover:text-danger-600">
            <LogOut className="w-5 h-5 mr-2" aria-hidden="true" />
            Cerrar sesión
          </Button>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-surface-900/50 lg:hidden"
          onClick={toggleSidebar}
          aria-hidden="true"
        />
      )}
    </>
  )
}