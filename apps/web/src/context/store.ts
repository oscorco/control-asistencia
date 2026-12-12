import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Site, User, Visitor, PreRegistration, AccessDevice, Notification } from '@/types'

interface AppState {
  currentSite: Site | null
  currentUser: User | null
  accessToken: string | null
  refreshToken: string | null
  sites: Site[]
  visitors: Visitor[]
  preRegistrations: PreRegistration[]
  devices: AccessDevice[]
  notifications: Notification[]
  sidebarOpen: boolean
  kioskMode: boolean
  language: 'es' | 'en'

  setCurrentSite: (site: Site | null) => void
  setCurrentUser: (user: User | null) => void
  setAuth: (user: User, accessToken: string, refreshToken: string) => void
  setTokens: (accessToken: string, refreshToken: string) => void
  logout: () => void
  setSites: (sites: Site[]) => void
  setVisitors: (visitors: Visitor[]) => void
  addVisitor: (visitor: Visitor) => void
  updateVisitor: (id: string, data: Partial<Visitor>) => void
  setPreRegistrations: (preRegs: PreRegistration[]) => void
  addPreRegistration: (preReg: PreRegistration) => void
  updatePreRegistration: (id: string, data: Partial<PreRegistration>) => void
  setDevices: (devices: AccessDevice[]) => void
  updateDeviceStatus: (id: string, status: AccessDevice['status']) => void
  setNotifications: (notifications: Notification[]) => void
  addNotification: (notification: Notification) => void
  markNotificationRead: (id: string) => void
  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void
  setKioskMode: (enabled: boolean) => void
  setLanguage: (lang: 'es' | 'en') => void
  reset: () => void
}

const initialState = {
  currentSite: null,
  currentUser: null,
  accessToken: null,
  refreshToken: null,
  sites: [],
  visitors: [],
  preRegistrations: [],
  devices: [],
  notifications: [],
  sidebarOpen: true,
  kioskMode: false,
  language: 'es' as const,
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      ...initialState,

      setCurrentSite: (site) => set({ currentSite: site }),
      setCurrentUser: (user) => set({ currentUser: user }),
      setAuth: (user, accessToken, refreshToken) => set({ currentUser: user, accessToken, refreshToken }),
      setTokens: (accessToken, refreshToken) => set({ accessToken, refreshToken }),
      logout: () => set({ currentUser: null, accessToken: null, refreshToken: null, currentSite: null, kioskMode: false }),
      setSites: (sites) => set({ sites }),
      setVisitors: (visitors) => set({ visitors }),
      addVisitor: (visitor) => set((state) => ({ visitors: [visitor, ...state.visitors] })),
      updateVisitor: (id, data) => set((state) => ({
        visitors: state.visitors.map(v => v.id === id ? { ...v, ...data, updatedAt: new Date().toISOString() } : v)
      })),
      setPreRegistrations: (preRegistrations) => set({ preRegistrations }),
      addPreRegistration: (preReg) => set((state) => ({ preRegistrations: [preReg, ...state.preRegistrations] })),
      updatePreRegistration: (id, data) => set((state) => ({
        preRegistrations: state.preRegistrations.map(p => p.id === id ? { ...p, ...data, updatedAt: new Date().toISOString() } : p)
      })),
      setDevices: (devices) => set({ devices }),
      updateDeviceStatus: (id, status) => set((state) => ({
        devices: state.devices.map(d => d.id === id ? { ...d, status, lastSeenAt: new Date().toISOString() } : d)
      })),
      setNotifications: (notifications) => set({ notifications }),
      addNotification: (notification) => set((state) => ({ notifications: [notification, ...state.notifications] })),
      markNotificationRead: (id) => set((state) => ({
        notifications: state.notifications.map(n => n.id === id ? { ...n, status: 'sent' as const, sentAt: new Date().toISOString() } : n)
      })),
      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      setKioskMode: (enabled) => set({ kioskMode: enabled }),
      setLanguage: (lang) => set({ language: lang }),
      reset: () => set(initialState),
    }),
    {
      name: 'visitor-app-storage',
      partialize: (state) => ({
        currentSite: state.currentSite,
        currentUser: state.currentUser,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        sidebarOpen: state.sidebarOpen,
        kioskMode: state.kioskMode,
        language: state.language,
      }),
    }
  )
)
