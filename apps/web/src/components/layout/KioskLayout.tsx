import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { useAppStore } from '@/context/store'

export function KioskLayout() {
  const { kioskMode, currentSite, setKioskMode } = useAppStore()
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  if (!kioskMode) {
    return <Outlet />
  }

  return (
    <div className="min-h-screen bg-surface-50">
      <header className="bg-primary-600 text-white shadow-lg">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold">VisitApp Kiosco</h1>
              <p className="text-primary-100 text-sm">{currentSite?.name || 'Seleccione una sede'}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-white font-medium leading-tight tabular-nums">
                {format(now, 'HH:mm:ss')}
              </p>
              <p className="text-primary-100 text-xs first-letter:uppercase">
                {format(now, "EEEE d 'de' MMMM", { locale: es })}
              </p>
            </div>
            <button
              onClick={() => setKioskMode(false)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-sm font-medium transition-colors"
              aria-label="Salir del modo kiosco"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-4 py-8" id="main-content" role="main">
        <Outlet />
      </main>
    </div>
  )
}
