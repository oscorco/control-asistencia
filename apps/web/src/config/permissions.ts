import type { UserRole } from '@/types'

/**
 * Control de acceso por rol (RBAC) del panel admin.
 *
 * Fuente única de verdad: qué secciones puede ver cada rol. Ajustar aquí
 * cambia a la vez el menú lateral (Sidebar) y la protección de rutas (App).
 */
export const ROUTE_ROLES: Record<string, UserRole[]> = {
  dashboard: ['admin', 'receptionist', 'security', 'host', 'viewer'],
  visitors: ['admin', 'receptionist', 'security', 'host'],
  preregister: ['admin', 'receptionist', 'host'],
  reports: ['admin', 'receptionist', 'security', 'viewer'],
  access: ['admin', 'security'],
  settings: ['admin'],
}

/** Roles que pueden operar el modo kiosco (recepción / front-desk). */
export const KIOSK_ROLES: UserRole[] = ['admin', 'receptionist', 'security']

/** ¿Puede este rol acceder a la ruta indicada? */
export function canAccess(role: UserRole | undefined, route: string): boolean {
  if (!role) return false
  const allowed = ROUTE_ROLES[route]
  return allowed ? allowed.includes(role) : false
}

/** Primera ruta permitida para el rol (destino por defecto tras login/redirección). */
export function firstAllowedRoute(role: UserRole | undefined): string {
  if (canAccess(role, 'dashboard')) return 'dashboard'
  return Object.keys(ROUTE_ROLES).find((r) => canAccess(role, r)) || 'dashboard'
}

/** ¿Puede este rol usar el modo kiosco? */
export function canUseKiosk(role: UserRole | undefined): boolean {
  return !!role && KIOSK_ROLES.includes(role)
}
