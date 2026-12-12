import { Bell, ChevronDown, Moon, Sun, Globe } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '@/context/store'
import { api } from '@/services/api'
import { cn } from '@/utils/cn'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { useState, useEffect } from 'react'

export function Header() {
  const { currentUser, currentSite, notifications, language, markNotificationRead, setNotifications, toggleSidebar, logout } = useAppStore()
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const loadNotifications = async () => {
    const res = await api.getNotifications()
    if (res.success && res.data) setNotifications(res.data)
  }

  useEffect(() => { if (currentUser) loadNotifications() }, [currentUser?.id])

  const handleMarkRead = async (id: string) => {
    const res = await api.markNotificationRead(id)
    if (res.success) markNotificationRead(id)
  }

  const unreadCount = notifications.filter(n => n.status === 'pending').length

  return (
    <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-sm border-b border-surface-200">
      <div className="flex items-center justify-between h-full px-4 lg:px-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={toggleSidebar} className="lg:hidden" aria-label="Abrir menú">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </Button>

          {currentSite && (
            <div className="hidden sm:block">
              <span className="text-sm font-medium text-surface-900">{currentSite.name}</span>
              <span className="ml-2 px-2 py-0.5 text-xs bg-surface-100 text-surface-600 rounded-full">
                {currentSite.city}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative hidden md:block">
            <Button variant="ghost" size="sm" onClick={() => { setNotificationOpen(true); loadNotifications() }} aria-label={`Notificaciones${unreadCount > 0 ? `, ${unreadCount} sin leer` : ''}`}>
              <Bell className="w-5 h-5 text-surface-600" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-danger-500 text-white text-xs font-medium rounded-full flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Button>
          </div>

          <div className="relative">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setProfileOpen(!profileOpen)}
              className="flex items-center gap-2 pr-3"
              aria-expanded={profileOpen}
              aria-haspopup="true"
            >
              <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
                <svg className="w-5 h-5 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <span className="hidden sm:block text-sm font-medium text-surface-700">{currentUser?.name}</span>
              <ChevronDown className="w-4 h-4 text-surface-400" aria-hidden="true" />
            </Button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-surface-200 py-1 z-50 animate-in">
                <div className="px-4 py-2 border-b border-surface-100">
                  <p className="text-sm font-medium text-surface-900">{currentUser?.name}</p>
                  <p className="text-xs text-surface-500">{currentUser?.email}</p>
                </div>
                <button className="w-full px-4 py-2 text-left text-sm text-surface-600 hover:bg-surface-50 flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  Mi perfil
                </button>
                <button className="w-full px-4 py-2 text-left text-sm text-surface-600 hover:bg-surface-50 flex items-center gap-2">
                  <Globe className="w-4 h-4" aria-hidden="true" />
                  Idioma: {language === 'es' ? 'Español' : 'English'}
                </button>
                <button className="w-full px-4 py-2 text-left text-sm text-surface-600 hover:bg-surface-50 flex items-center gap-2">
                  {language === 'es' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                  Tema: Sistema
                </button>
                <hr className="my-1 border-surface-100" />
                <button onClick={handleLogout} className="w-full px-4 py-2 text-left text-sm text-danger-600 hover:bg-danger-50 flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  Cerrar sesión
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal
        isOpen={notificationOpen}
        onClose={() => setNotificationOpen(false)}
        title="Notificaciones"
        size="lg"
      >
        <div className="max-h-96 overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="text-center py-8 text-surface-500">
              <Bell className="w-12 h-12 mx-auto mb-3 text-surface-300" aria-hidden="true" />
              <p>No hay notificaciones</p>
            </div>
          ) : (
            <ul className="divide-y divide-surface-100" role="list">
              {notifications.map((notification) => (
                <li key={notification.id} className="p-4 hover:bg-surface-50">
                  <div className="flex items-start gap-3">
                    <div className={cn(
                      'w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0',
                      notification.type === 'visitor_arrived' && 'bg-success-50 text-success-600',
                      notification.type === 'visitor_departed' && 'bg-primary-50 text-primary-600',
                      notification.type === 'visitor_overdue' && 'bg-warning-50 text-warning-600',
                      notification.type === 'access_denied' && 'bg-danger-50 text-danger-600',
                      notification.type === 'system_alert' && 'bg-surface-100 text-surface-600',
                    )}>
                      {notification.type === 'visitor_arrived' && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg>}
                      {notification.type === 'visitor_departed' && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>}
                      {notification.type === 'visitor_overdue' && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>}
                      {notification.type === 'access_denied' && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>}
                      {notification.type === 'system_alert' && <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-surface-900">{notification.subject}</p>
                      <p className="text-sm text-surface-600 mt-0.5">{notification.message}</p>
                      <p className="text-xs text-surface-400 mt-1">
                        {new Date(notification.createdAt || notification.sentAt || Date.now()).toLocaleString('es-CO')}
                      </p>
                    </div>
                    {notification.status === 'pending' && (
                      <Button variant="ghost" size="sm" onClick={() => handleMarkRead(notification.id)} className="text-primary-600 hover:text-primary-700">
                        Marcar leída
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Modal>
    </header>
  )
}