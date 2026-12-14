import type {
  Site,
  User,
  Visitor,
  PreRegistration,
  AccessLog,
  Notification,
  VisitorStats,
  ReportFilters,
  AccessDevice,
  AuditLog,
  PaginatedResponse,
  ApiResponse,
  AuthSession,
} from '@/types'
import { http, qs } from './http'

export type MailConfigPublic = {
  host: string
  port: number
  secure: boolean
  username: string
  from: string
  enabled: boolean
  hasPassword: boolean
  source: 'db' | 'env' | 'none'
}

export type MailConfigInput = {
  host?: string
  port?: number
  secure?: boolean
  username?: string
  password?: string
  from?: string
  enabled?: boolean
}

export type MailTestResult = {
  delivered: boolean
  source: 'db' | 'env' | 'none'
  to: string
  error?: string
}

/**
 * Capa de API: habla con el backend NestJS vía HTTP. Las firmas se mantienen
 * idénticas a la versión mock anterior, por lo que las páginas no cambian.
 */
export const api = {
  // --- Auth ---
  async login(email: string, password: string): Promise<ApiResponse<AuthSession>> {
    return http<AuthSession>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })
  },

  async me(): Promise<ApiResponse<User>> {
    return http<User>('/auth/me')
  },

  // --- Sedes ---
  async getSites(): Promise<ApiResponse<Site[]>> {
    return http<Site[]>('/sites')
  },

  async getSite(id: string): Promise<ApiResponse<Site>> {
    return http<Site>(`/sites/${id}`)
  },

  async createSite(data: Partial<Site>): Promise<ApiResponse<Site>> {
    return http<Site>('/sites', { method: 'POST', body: JSON.stringify(data) })
  },

  async updateSite(id: string, data: Partial<Site>): Promise<ApiResponse<Site>> {
    return http<Site>(`/sites/${id}`, { method: 'PATCH', body: JSON.stringify(data) })
  },

  async deleteSite(id: string): Promise<ApiResponse<{ id: string }>> {
    return http<{ id: string }>(`/sites/${id}`, { method: 'DELETE' })
  },

  async getMailConfig(): Promise<ApiResponse<MailConfigPublic>> {
    return http<MailConfigPublic>('/mail/config')
  },

  async saveMailConfig(data: MailConfigInput): Promise<ApiResponse<MailConfigPublic>> {
    return http<MailConfigPublic>('/mail/config', { method: 'PUT', body: JSON.stringify(data) })
  },

  async sendTestEmail(to: string): Promise<ApiResponse<MailTestResult>> {
    return http<MailTestResult>('/mail/test', { method: 'POST', body: JSON.stringify({ to }) })
  },

  // --- Usuarios ---
  async getUsers(siteId?: string): Promise<ApiResponse<User[]>> {
    return http<User[]>(`/users${qs({ siteId })}`)
  },

  async getUser(id: string): Promise<ApiResponse<User>> {
    return http<User>(`/users/${id}`)
  },

  // --- Visitantes ---
  async getVisitors(
    siteId: string,
    page = 1,
    pageSize = 20,
    filters?: Partial<ReportFilters>,
  ): Promise<ApiResponse<PaginatedResponse<Visitor>>> {
    return http<PaginatedResponse<Visitor>>(
      `/sites/${siteId}/visitors${qs({
        page,
        pageSize,
        status: filters?.status?.[0],
        dateFrom: filters?.dateFrom,
        dateTo: filters?.dateTo,
        hostId: filters?.hostId,
        search: filters?.search,
      })}`,
    )
  },

  async getVisitor(id: string): Promise<ApiResponse<Visitor>> {
    return http<Visitor>(`/visitors/${id}`)
  },

  async checkInVisitor(
    siteId: string,
    data: Partial<Visitor> & { preRegistrationId?: string; qrCode?: string },
  ): Promise<ApiResponse<Visitor>> {
    return http<Visitor>(`/sites/${siteId}/visitors/check-in`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  async checkOutVisitor(visitorId: string, _siteId: string): Promise<ApiResponse<Visitor>> {
    return http<Visitor>(`/visitors/${visitorId}/check-out`, { method: 'POST' })
  },

  async updateVisitor(id: string, data: Partial<Visitor>): Promise<ApiResponse<Visitor>> {
    return http<Visitor>(`/visitors/${id}`, { method: 'PATCH', body: JSON.stringify(data) })
  },

  async deleteVisitor(id: string): Promise<ApiResponse<{ id: string }>> {
    return http<{ id: string }>(`/visitors/${id}`, { method: 'DELETE' })
  },

  // --- Pre-registros ---
  async getPreRegistrations(
    siteId: string,
    page = 1,
    pageSize = 20,
  ): Promise<ApiResponse<PaginatedResponse<PreRegistration>>> {
    return http<PaginatedResponse<PreRegistration>>(`/sites/${siteId}/preregistrations${qs({ page, pageSize })}`)
  },

  async createPreRegistration(
    data: Omit<PreRegistration, 'id' | 'qrCode' | 'status' | 'createdAt' | 'updatedAt'>,
  ): Promise<ApiResponse<PreRegistration>> {
    return http<PreRegistration>(`/sites/${data.siteId}/preregistrations`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  async updatePreRegistration(id: string, data: Partial<PreRegistration>): Promise<ApiResponse<PreRegistration>> {
    return http<PreRegistration>(`/preregistrations/${id}`, { method: 'PATCH', body: JSON.stringify(data) })
  },

  async cancelPreRegistration(id: string): Promise<ApiResponse<void>> {
    return http<void>(`/preregistrations/${id}`, { method: 'DELETE' })
  },

  // --- Accesos ---
  async getAccessLogs(
    siteId: string,
    page = 1,
    pageSize = 50,
  ): Promise<ApiResponse<PaginatedResponse<AccessLog>>> {
    return http<PaginatedResponse<AccessLog>>(`/sites/${siteId}/access-logs${qs({ page, pageSize })}`)
  },

  async getDevices(siteId: string): Promise<ApiResponse<AccessDevice[]>> {
    return http<AccessDevice[]>(`/sites/${siteId}/devices`)
  },

  async createDevice(siteId: string, data: Partial<AccessDevice>): Promise<ApiResponse<AccessDevice>> {
    return http<AccessDevice>(`/sites/${siteId}/devices`, { method: 'POST', body: JSON.stringify(data) })
  },

  async updateDevice(id: string, data: Partial<AccessDevice>): Promise<ApiResponse<AccessDevice>> {
    return http<AccessDevice>(`/devices/${id}`, { method: 'PATCH', body: JSON.stringify(data) })
  },

  async deleteDevice(id: string): Promise<ApiResponse<{ id: string }>> {
    return http<{ id: string }>(`/devices/${id}`, { method: 'DELETE' })
  },

  async testDevice(id: string): Promise<ApiResponse<AccessDevice>> {
    return http<AccessDevice>(`/devices/${id}/test`, { method: 'POST' })
  },

  async getNotifications(): Promise<ApiResponse<Notification[]>> {
    return http<Notification[]>('/notifications')
  },

  async markNotificationRead(id: string): Promise<ApiResponse<Notification>> {
    return http<Notification>(`/notifications/${id}/read`, { method: 'POST' })
  },

  // --- Reportes / estadísticas ---
  async getVisitorStats(siteId: string, dateFrom: string, dateTo: string): Promise<ApiResponse<VisitorStats>> {
    return http<VisitorStats>(`/sites/${siteId}/stats${qs({ dateFrom, dateTo })}`)
  },

  async getAuditLogs(
    siteId: string,
    page = 1,
    pageSize = 50,
  ): Promise<ApiResponse<PaginatedResponse<AuditLog>>> {
    return http<PaginatedResponse<AuditLog>>(`/sites/${siteId}/audit-logs${qs({ page, pageSize })}`)
  },
}

// --- Helpers de presentación (sin cambios respecto a la versión anterior) ---

export const generateQRCode = (data: string): string => {
  return `data:image/svg+xml;base64,${btoa(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="white"/><text x="50" y="50" font-size="8" text-anchor="middle" fill="black">${data}</text></svg>`)}`
}

export const formatDateTime = (dateString: string, locale = 'es-CO'): string => {
  return new Date(dateString).toLocaleString(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export const formatDate = (dateString: string, locale = 'es-CO'): string => {
  return new Date(dateString).toLocaleDateString(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

export const formatTime = (dateString: string, locale = 'es-CO'): string => {
  return new Date(dateString).toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export const getVisitorStatusLabel = (status: Visitor['status']): string => {
  const labels: Record<Visitor['status'], string> = {
    pre_registered: 'Pre-registrado',
    checked_in: 'Dentro',
    checked_out: 'Salió',
    expired: 'Expirado',
    cancelled: 'Cancelado',
    denied: 'Denegado',
  }
  return labels[status] || status
}

export const getVisitorStatusColor = (status: Visitor['status']): string => {
  const colors: Record<Visitor['status'], 'success' | 'warning' | 'danger' | 'primary' | 'gray'> = {
    pre_registered: 'primary',
    checked_in: 'success',
    checked_out: 'gray',
    expired: 'warning',
    cancelled: 'danger',
    denied: 'danger',
  }
  return colors[status] || 'gray'
}
