import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { useAppStore } from '@/context/store'
import { cn } from '@/utils/cn'

export function AdminLayout() {
  const { sidebarOpen, kioskMode } = useAppStore()

  if (kioskMode) {
    return <Outlet />
  }

  return (
    <div className="min-h-screen bg-surface-50">
      <Sidebar />
      <div className={cn('lg:pl-64 pl-0 transition-all duration-300', sidebarOpen && 'pl-64')}>
        <Header />
        <main className="pt-16 p-4 lg:p-6" id="main-content" role="main">
          <Outlet />
        </main>
      </div>
    </div>
  )
}