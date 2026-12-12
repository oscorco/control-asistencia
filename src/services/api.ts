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
  SiteSettings,
} from '@/types'

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

// Compara una fecha ISO completa contra límites en formato yyyy-MM-dd (lo que
// entregan los <input type="date">), usando sólo la parte de día para evitar
// que un timestamp con hora quede fuera del rango por el componente de tiempo.
const inDateRange = (iso: string, from?: string, to?: string): boolean => {
  const day = iso.slice(0, 10)
  if (from && day < from.slice(0, 10)) return false
  if (to && day > to.slice(0, 10)) return false
  return true
}

// Genera los últimos n días (terminando hoy) con los conteos indicados, para
// que el eje temporal de los gráficos sea siempre relativo a la fecha actual.
const lastNDays = (n: number, counts: number[]): { date: string; count: number }[] => {
  const out: { date: string; count: number }[] = []
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    out.push({ date: d.toISOString().slice(0, 10), count: counts[n - 1 - i] ?? 0 })
  }
  return out
}

const mockSites: Site[] = [
  {
    id: 'site-1',
    name: 'Sede Principal - Bogotá',
    address: 'Calle 72 # 10-07',
    city: 'Bogotá',
    timezone: 'America/Bogota',
    accessControlEnabled: true,
    settings: {
      requirePhoto: true,
      requireDocument: true,
      documentTypes: ['CC', 'CE', 'PA', 'NIT'],
      maxVisitDurationHours: 8,
      autoCheckoutEnabled: true,
      autoCheckoutTime: '18:00',
      dataRetentionDays: 365,
      notifyHostOnArrival: true,
      notifyHostOnDeparture: true,
      badgePrintingEnabled: true,
      languages: ['es'],
    },
  },
  {
    id: 'site-2',
    name: 'Sede Norte - Medellín',
    address: 'Carrera 43A # 1 Sur - 140',
    city: 'Medellín',
    timezone: 'America/Bogota',
    accessControlEnabled: true,
    settings: {
      requirePhoto: true,
      requireDocument: true,
      documentTypes: ['CC', 'CE', 'PA'],
      maxVisitDurationHours: 10,
      autoCheckoutEnabled: true,
      autoCheckoutTime: '19:00',
      dataRetentionDays: 365,
      notifyHostOnArrival: true,
      notifyHostOnDeparture: false,
      badgePrintingEnabled: true,
      languages: ['es'],
    },
  },
  {
    id: 'site-3',
    name: 'Sede Cali',
    address: 'Av. 6N # 25N-45',
    city: 'Cali',
    timezone: 'America/Bogota',
    accessControlEnabled: false,
    settings: {
      requirePhoto: false,
      requireDocument: true,
      documentTypes: ['CC', 'CE'],
      maxVisitDurationHours: 12,
      autoCheckoutEnabled: false,
      autoCheckoutTime: '20:00',
      dataRetentionDays: 180,
      notifyHostOnArrival: true,
      notifyHostOnDeparture: true,
      badgePrintingEnabled: false,
      languages: ['es'],
    },
  },
]

const mockUsers: User[] = [
  {
    id: 'user-1',
    email: 'admin@empresa.com',
    name: 'Carlos Rodríguez',
    role: 'admin',
    siteIds: ['site-1', 'site-2', 'site-3'],
    createdAt: '2024-01-15T08:00:00Z',
    updatedAt: '2024-01-15T08:00:00Z',
  },
  {
    id: 'user-2',
    email: 'recepcion@empresa.com',
    name: 'María González',
    role: 'receptionist',
    siteIds: ['site-1'],
    createdAt: '2024-02-01T08:00:00Z',
    updatedAt: '2024-02-01T08:00:00Z',
  },
  {
    id: 'user-3',
    email: 'seguridad@empresa.com',
    name: 'José Martínez',
    role: 'security',
    siteIds: ['site-1', 'site-2'],
    createdAt: '2024-02-15T08:00:00Z',
    updatedAt: '2024-02-15T08:00:00Z',
  },
  {
    id: 'user-4',
    email: 'ana.torres@empresa.com',
    name: 'Ana Torres',
    role: 'host',
    siteIds: ['site-1'],
    createdAt: '2024-03-01T08:00:00Z',
    updatedAt: '2024-03-01T08:00:00Z',
  },
  {
    id: 'user-5',
    email: 'carlos.ramirez@empresa.com',
    name: 'Carlos Ramírez',
    role: 'host',
    siteIds: ['site-2'],
    createdAt: '2024-03-10T08:00:00Z',
    updatedAt: '2024-03-10T08:00:00Z',
  },
]

const mockVisitors: Visitor[] = [
  {
    id: 'vis-1',
    preRegistrationId: 'pre-1',
    siteId: 'site-1',
    firstName: 'Juan',
    lastName: 'Pérez',
    email: 'juan.perez@proveedor.com',
    phone: '+57 300 123 4567',
    documentType: 'CC',
    documentNumber: '1234567890',
    photoUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Juan',
    company: 'Tech Solutions SAS',
    position: 'Ingeniero Senior',
    purpose: 'Reunión técnica proyecto Alpha',
    hostId: 'user-4',
    hostName: 'Ana Torres',
    hostEmail: 'ana.torres@empresa.com',
    status: 'checked_in',
    checkInAt: '2024-12-11T09:15:00Z',
    expectedAt: '2024-12-11T09:00:00Z',
    badgeNumber: 'V-001',
    qrCode: 'VIS-001-ABC123',
    createdAt: '2024-12-10T14:30:00Z',
    updatedAt: '2024-12-11T09:15:00Z',
    createdBy: 'user-4',
  },
  {
    id: 'vis-2',
    preRegistrationId: 'pre-2',
    siteId: 'site-1',
    firstName: 'María',
    lastName: 'López',
    email: 'maria.lopez@consultora.com',
    phone: '+57 310 987 6543',
    documentType: 'CC',
    documentNumber: '0987654321',
    photoUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Maria',
    company: 'Consultora Integral',
    position: 'Gerente de Proyectos',
    purpose: 'Auditoría interna Q4',
    hostId: 'user-4',
    hostName: 'Ana Torres',
    hostEmail: 'ana.torres@empresa.com',
    status: 'checked_in',
    checkInAt: '2024-12-11T10:30:00Z',
    expectedAt: '2024-12-11T10:00:00Z',
    badgeNumber: 'V-002',
    qrCode: 'VIS-002-DEF456',
    createdAt: '2024-12-10T16:45:00Z',
    updatedAt: '2024-12-11T10:30:00Z',
    createdBy: 'user-4',
  },
  {
    id: 'vis-3',
    siteId: 'site-1',
    firstName: 'Pedro',
    lastName: 'García',
    phone: '+57 315 555 0123',
    documentType: 'CC',
    documentNumber: '1122334455',
    company: 'Mantenimiento Express',
    position: 'Técnico HVAC',
    purpose: 'Mantenimiento preventivo aires acondicionados',
    hostId: 'user-4',
    hostName: 'Ana Torres',
    hostEmail: 'ana.torres@empresa.com',
    status: 'checked_out',
    checkInAt: '2024-12-11T07:00:00Z',
    checkOutAt: '2024-12-11T11:30:00Z',
    badgeNumber: 'V-003',
    qrCode: 'VIS-003-GHI789',
    createdAt: '2024-12-11T06:55:00Z',
    updatedAt: '2024-12-11T11:30:00Z',
    createdBy: 'user-2',
  },
  {
    id: 'vis-4',
    siteId: 'site-2',
    firstName: 'Laura',
    lastName: 'Martínez',
    email: 'laura.martinez@cliente.com',
    phone: '+57 320 111 2233',
    documentType: 'CC',
    documentNumber: '5566778899',
    photoUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Laura',
    company: 'Cliente Mayorista',
    position: 'Directora Comercial',
    purpose: 'Visita comercial - Renovación contrato',
    hostId: 'user-5',
    hostName: 'Carlos Ramírez',
    hostEmail: 'carlos.ramirez@empresa.com',
    status: 'checked_in',
    checkInAt: '2024-12-11T11:00:00Z',
    expectedAt: '2024-12-11T11:00:00Z',
    badgeNumber: 'V-004',
    qrCode: 'VIS-004-JKL012',
    createdAt: '2024-12-11T10:55:00Z',
    updatedAt: '2024-12-11T11:00:00Z',
    createdBy: 'user-5',
  },
]

const mockPreRegistrations: PreRegistration[] = [
  {
    id: 'pre-1',
    siteId: 'site-1',
    visitorFirstName: 'Juan',
    visitorLastName: 'Pérez',
    visitorEmail: 'juan.perez@proveedor.com',
    visitorPhone: '+57 300 123 4567',
    visitorDocumentType: 'CC',
    visitorDocumentNumber: '1234567890',
    visitorCompany: 'Tech Solutions SAS',
    visitorPosition: 'Ingeniero Senior',
    purpose: 'Reunión técnica proyecto Alpha',
    hostId: 'user-4',
    hostName: 'Ana Torres',
    hostEmail: 'ana.torres@empresa.com',
    expectedAt: '2024-12-11T09:00:00Z',
    expiresAt: '2024-12-11T18:00:00Z',
    status: 'used',
    qrCode: 'VIS-001-ABC123',
    createdAt: '2024-12-10T14:30:00Z',
    updatedAt: '2024-12-11T09:15:00Z',
    createdBy: 'user-4',
  },
  {
    id: 'pre-2',
    siteId: 'site-1',
    visitorFirstName: 'María',
    visitorLastName: 'López',
    visitorEmail: 'maria.lopez@consultora.com',
    visitorPhone: '+57 310 987 6543',
    visitorDocumentType: 'CC',
    visitorDocumentNumber: '0987654321',
    visitorCompany: 'Consultora Integral',
    visitorPosition: 'Gerente de Proyectos',
    purpose: 'Auditoría interna Q4',
    hostId: 'user-4',
    hostName: 'Ana Torres',
    hostEmail: 'ana.torres@empresa.com',
    expectedAt: '2024-12-11T10:00:00Z',
    expiresAt: '2024-12-11T19:00:00Z',
    status: 'used',
    qrCode: 'VIS-002-DEF456',
    createdAt: '2024-12-10T16:45:00Z',
    updatedAt: '2024-12-11T10:30:00Z',
    createdBy: 'user-4',
  },
  {
    id: 'pre-3',
    siteId: 'site-1',
    visitorFirstName: 'Andrés',
    visitorLastName: 'Ruiz',
    visitorEmail: 'andres.ruiz@proveedor.com',
    visitorPhone: '+57 312 444 5566',
    visitorDocumentType: 'CC',
    visitorDocumentNumber: '9988776655',
    visitorCompany: 'Suministros Office',
    visitorPosition: 'Ejecutivo de Cuentas',
    purpose: 'Entrega de suministros de oficina',
    hostId: 'user-4',
    hostName: 'Ana Torres',
    hostEmail: 'ana.torres@empresa.com',
    expectedAt: '2024-12-11T14:00:00Z',
    expiresAt: '2024-12-11T16:00:00Z',
    status: 'pending',
    qrCode: 'VIS-005-MNO345',
    createdAt: '2024-12-11T08:00:00Z',
    updatedAt: '2024-12-11T08:00:00Z',
    createdBy: 'user-4',
  },
  {
    id: 'pre-4',
    siteId: 'site-2',
    visitorFirstName: 'Sofía',
    visitorLastName: 'Vargas',
    visitorEmail: 'sofia.vargas@auditoria.com',
    visitorPhone: '+57 318 777 8899',
    visitorDocumentType: 'CC',
    visitorDocumentNumber: '3344556677',
    visitorCompany: 'Auditores Asociados',
    visitorPosition: 'Auditora Senior',
    purpose: 'Auditoría financiera anual',
    hostId: 'user-5',
    hostName: 'Carlos Ramírez',
    hostEmail: 'carlos.ramirez@empresa.com',
    expectedAt: '2024-12-12T08:00:00Z',
    expiresAt: '2024-12-12T17:00:00Z',
    status: 'pending',
    qrCode: 'VIS-006-PQR678',
    createdAt: '2024-12-11T09:30:00Z',
    updatedAt: '2024-12-11T09:30:00Z',
    createdBy: 'user-5',
  },
]

const mockAccessLogs: AccessLog[] = [
  { id: 'acc-1', visitorId: 'vis-1', siteId: 'site-1', deviceId: 'dev-1', deviceName: 'Torniquete Principal', direction: 'entry', method: 'qr', timestamp: '2024-12-11T09:15:00Z', success: true },
  { id: 'acc-2', visitorId: 'vis-2', siteId: 'site-1', deviceId: 'dev-1', deviceName: 'Torniquete Principal', direction: 'entry', method: 'qr', timestamp: '2024-12-11T10:30:00Z', success: true },
  { id: 'acc-3', visitorId: 'vis-3', siteId: 'site-1', deviceId: 'dev-2', deviceName: 'Puerta Trasera', direction: 'entry', method: 'manual', timestamp: '2024-12-11T07:00:00Z', success: true },
  { id: 'acc-4', visitorId: 'vis-3', siteId: 'site-1', deviceId: 'dev-2', deviceName: 'Puerta Trasera', direction: 'exit', method: 'manual', timestamp: '2024-12-11T11:30:00Z', success: true },
  { id: 'acc-5', visitorId: 'vis-4', siteId: 'site-2', deviceId: 'dev-3', deviceName: 'Recepción Medellín', direction: 'entry', method: 'qr', timestamp: '2024-12-11T11:00:00Z', success: true },
]

const mockDevices: AccessDevice[] = [
  { id: 'dev-1', siteId: 'site-1', name: 'Torniquete Principal', type: 'turnstile', location: 'Lobby Principal', ipAddress: '192.168.1.100', status: 'online', lastSeenAt: '2024-12-11T11:30:00Z', config: {} },
  { id: 'dev-2', siteId: 'site-1', name: 'Puerta Trasera', type: 'door', location: 'Área de Cargas', ipAddress: '192.168.1.101', status: 'online', lastSeenAt: '2024-12-11T11:25:00Z', config: {} },
  { id: 'dev-3', siteId: 'site-2', name: 'Recepción Medellín', type: 'kiosk', location: 'Recepción Piso 1', ipAddress: '192.168.2.100', status: 'online', lastSeenAt: '2024-12-11T11:28:00Z', config: {} },
  { id: 'dev-4', siteId: 'site-3', name: 'Kiosco Cali', type: 'kiosk', location: 'Entrada Principal', ipAddress: '192.168.3.100', status: 'offline', lastSeenAt: '2024-12-11T08:00:00Z', config: {} },
]

const mockNotifications: Notification[] = [
  { id: 'not-1', type: 'visitor_arrived', recipientId: 'user-4', recipientEmail: 'ana.torres@empresa.com', subject: 'Su visitante ha llegado', message: 'Juan Pérez de Tech Solutions SAS ha llegado para su reunión programada a las 9:00 AM.', status: 'sent', sentAt: '2024-12-11T09:15:05Z', metadata: { visitorId: 'vis-1' } },
  { id: 'not-2', type: 'visitor_arrived', recipientId: 'user-4', recipientEmail: 'ana.torres@empresa.com', subject: 'Su visitante ha llegado', message: 'María López de Consultora Integral ha llegado para la auditoría programada a las 10:00 AM.', status: 'sent', sentAt: '2024-12-11T10:30:05Z', metadata: { visitorId: 'vis-2' } },
  { id: 'not-3', type: 'visitor_arrived', recipientId: 'user-5', recipientEmail: 'carlos.ramirez@empresa.com', subject: 'Su visitante ha llegado', message: 'Laura Martínez de Cliente Mayorista ha llegado para la visita comercial programada a las 11:00 AM.', status: 'sent', sentAt: '2024-12-11T11:00:05Z', metadata: { visitorId: 'vis-4' } },
]

const mockAuditLogs: AuditLog[] = [
  { id: 'aud-1', userId: 'user-4', userName: 'Ana Torres', action: 'create', resource: 'pre_registration', resourceId: 'pre-3', details: { visitorName: 'Andrés Ruiz' }, ipAddress: '192.168.1.50', userAgent: 'Mozilla/5.0...', timestamp: '2024-12-11T08:00:00Z' },
  { id: 'aud-2', userId: 'user-2', userName: 'María González', action: 'check_in', resource: 'visitor', resourceId: 'vis-3', details: { method: 'manual' }, ipAddress: '192.168.1.51', userAgent: 'Mozilla/5.0...', timestamp: '2024-12-11T06:55:00Z' },
  { id: 'aud-3', userId: 'user-2', userName: 'María González', action: 'check_out', resource: 'visitor', resourceId: 'vis-3', details: { method: 'manual' }, ipAddress: '192.168.1.51', userAgent: 'Mozilla/5.0...', timestamp: '2024-12-11T11:30:00Z' },
]

// Los mocks nacieron anclados al 2024-12-11. Para que el Dashboard y los
// reportes (que filtran por rangos relativos a "hoy") muestren datos, se
// desplazan todas las fechas conservando su separación relativa, de modo que
// el día más reciente del dataset coincida con la fecha actual.
;(function normalizeMockDatesToToday() {
  const anchor = new Date('2024-12-11T12:00:00Z').getTime()
  const offset = Date.now() - anchor
  const shift = (iso?: string) => (iso ? new Date(new Date(iso).getTime() + offset).toISOString() : iso)
  const shiftReq = (iso: string) => shift(iso)!

  mockVisitors.forEach(v => {
    v.createdAt = shiftReq(v.createdAt)
    v.updatedAt = shiftReq(v.updatedAt)
    v.checkInAt = shift(v.checkInAt)
    v.checkOutAt = shift(v.checkOutAt)
    v.expectedAt = shift(v.expectedAt)
  })
  mockPreRegistrations.forEach(p => {
    p.createdAt = shiftReq(p.createdAt)
    p.updatedAt = shiftReq(p.updatedAt)
    p.expectedAt = shiftReq(p.expectedAt)
    p.expiresAt = shiftReq(p.expiresAt)
  })
  mockAccessLogs.forEach(l => { l.timestamp = shiftReq(l.timestamp) })
  mockAuditLogs.forEach(a => { a.timestamp = shiftReq(a.timestamp) })
  mockNotifications.forEach(n => { n.sentAt = shift(n.sentAt) })
})()

export const api = {
  async getSites(): Promise<ApiResponse<Site[]>> {
    await delay(300)
    return { success: true, data: mockSites }
  },

  async getSite(id: string): Promise<ApiResponse<Site>> {
    await delay(200)
    const site = mockSites.find(s => s.id === id)
    return site ? { success: true, data: site } : { success: false, error: { code: 'NOT_FOUND', message: 'Sede no encontrada' } }
  },

  async getUsers(siteId?: string): Promise<ApiResponse<User[]>> {
    await delay(200)
    let users = mockUsers
    if (siteId) users = users.filter(u => u.siteIds.includes(siteId))
    return { success: true, data: users }
  },

  async getUser(id: string): Promise<ApiResponse<User>> {
    await delay(150)
    const user = mockUsers.find(u => u.id === id)
    return user ? { success: true, data: user } : { success: false, error: { code: 'NOT_FOUND', message: 'Usuario no encontrado' } }
  },

  async getVisitors(siteId: string, page = 1, pageSize = 20, filters?: Partial<ReportFilters>): Promise<ApiResponse<PaginatedResponse<Visitor>>> {
    await delay(300)
    let visitors = mockVisitors.filter(v => v.siteId === siteId)
    if (filters?.status?.length) visitors = visitors.filter(v => filters.status!.includes(v.status))
    if (filters?.dateFrom || filters?.dateTo) visitors = visitors.filter(v => inDateRange(v.createdAt, filters.dateFrom, filters.dateTo))
    if (filters?.hostId) visitors = visitors.filter(v => v.hostId === filters.hostId)
    if (filters?.search) {
      const s = filters.search.toLowerCase()
      visitors = visitors.filter(v =>
        `${v.firstName} ${v.lastName}`.toLowerCase().includes(s) ||
        v.documentNumber.includes(s) ||
        (v.company?.toLowerCase().includes(s) ?? false)
      )
    }
    const total = visitors.length
    const start = (page - 1) * pageSize
    const data = visitors.slice(start, start + pageSize)
    return { success: true, data: { data, total, page, pageSize, totalPages: Math.ceil(total / pageSize) } }
  },

  async getVisitor(id: string): Promise<ApiResponse<Visitor>> {
    await delay(150)
    const visitor = mockVisitors.find(v => v.id === id)
    return visitor ? { success: true, data: visitor } : { success: false, error: { code: 'NOT_FOUND', message: 'Visitante no encontrado' } }
  },

  async checkInVisitor(siteId: string, data: Partial<Visitor> & { preRegistrationId?: string; qrCode?: string }): Promise<ApiResponse<Visitor>> {
    await delay(500)
    if (data.preRegistrationId) {
      const preReg = mockPreRegistrations.find(p => p.id === data.preRegistrationId)
      if (preReg && preReg.status === 'pending') {
        preReg.status = 'used'
        const visitor: Visitor = {
          id: `vis-${Date.now()}`,
          preRegistrationId: data.preRegistrationId,
          siteId,
          firstName: preReg.visitorFirstName,
          lastName: preReg.visitorLastName,
          email: preReg.visitorEmail,
          phone: preReg.visitorPhone,
          documentType: preReg.visitorDocumentType,
          documentNumber: preReg.visitorDocumentNumber,
          company: preReg.visitorCompany,
          position: preReg.visitorPosition,
          purpose: preReg.purpose,
          hostId: preReg.hostId,
          hostName: preReg.hostName,
          hostEmail: preReg.hostEmail,
          status: 'checked_in',
          checkInAt: new Date().toISOString(),
          expectedAt: preReg.expectedAt,
          badgeNumber: `V-${String(mockVisitors.length + 1).padStart(3, '0')}`,
          qrCode: preReg.qrCode,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          createdBy: 'kiosk',
        }
        mockVisitors.push(visitor)
        mockAccessLogs.push({
          id: `acc-${Date.now()}`,
          visitorId: visitor.id,
          siteId,
          deviceId: 'kiosk-1',
          deviceName: 'Kiosco Recepción',
          direction: 'entry',
          method: 'qr',
          timestamp: visitor.checkInAt,
          success: true,
        })
        return { success: true, data: visitor }
      }
    }
    return { success: false, error: { code: 'INVALID_PREREG', message: 'Pre-registro inválido o ya utilizado' } }
  },

  async checkOutVisitor(visitorId: string, siteId: string): Promise<ApiResponse<Visitor>> {
    await delay(400)
    const visitor = mockVisitors.find(v => v.id === visitorId && v.siteId === siteId)
    if (visitor && visitor.status === 'checked_in') {
      visitor.status = 'checked_out'
      visitor.checkOutAt = new Date().toISOString()
      visitor.updatedAt = new Date().toISOString()
      mockAccessLogs.push({
        id: `acc-${Date.now()}`,
        visitorId,
        siteId,
        deviceId: 'kiosk-1',
        deviceName: 'Kiosco Recepción',
        direction: 'exit',
        method: 'manual',
        timestamp: visitor.checkOutAt,
        success: true,
      })
      return { success: true, data: visitor }
    }
    return { success: false, error: { code: 'INVALID_STATE', message: 'Visitante no está en estado de check-in' } }
  },

  async getPreRegistrations(siteId: string, page = 1, pageSize = 20): Promise<ApiResponse<PaginatedResponse<PreRegistration>>> {
    await delay(250)
    const preRegs = mockPreRegistrations.filter(p => p.siteId === siteId)
    const total = preRegs.length
    const start = (page - 1) * pageSize
    const data = preRegs.slice(start, start + pageSize)
    return { success: true, data: { data, total, page, pageSize, totalPages: Math.ceil(total / pageSize) } }
  },

  async createPreRegistration(data: Omit<PreRegistration, 'id' | 'qrCode' | 'status' | 'createdAt' | 'updatedAt'>): Promise<ApiResponse<PreRegistration>> {
    await delay(400)
    const preReg: PreRegistration = {
      ...data,
      id: `pre-${Date.now()}`,
      status: 'pending',
      qrCode: `VIS-${String(mockPreRegistrations.length + 1).padStart(3, '0')}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    mockPreRegistrations.push(preReg)
    return { success: true, data: preReg }
  },

  async cancelPreRegistration(id: string): Promise<ApiResponse<void>> {
    await delay(200)
    const preReg = mockPreRegistrations.find(p => p.id === id)
    if (preReg) {
      preReg.status = 'cancelled'
      preReg.updatedAt = new Date().toISOString()
      return { success: true }
    }
    return { success: false, error: { code: 'NOT_FOUND', message: 'Pre-registro no encontrado' } }
  },

  async getAccessLogs(siteId: string, page = 1, pageSize = 50): Promise<ApiResponse<PaginatedResponse<AccessLog>>> {
    await delay(250)
    const logs = mockAccessLogs.filter(l => l.siteId === siteId).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    const total = logs.length
    const start = (page - 1) * pageSize
    const data = logs.slice(start, start + pageSize)
    return { success: true, data: { data, total, page, pageSize, totalPages: Math.ceil(total / pageSize) } }
  },

  async getDevices(siteId: string): Promise<ApiResponse<AccessDevice[]>> {
    await delay(200)
    const devices = mockDevices.filter(d => d.siteId === siteId)
    return { success: true, data: devices }
  },

  async getNotifications(userId: string, unreadOnly = false): Promise<ApiResponse<Notification[]>> {
    await delay(200)
    let notifs = mockNotifications.filter(n => n.recipientId === userId)
    if (unreadOnly) notifs = notifs.filter(n => n.status === 'pending')
    return { success: true, data: notifs }
  },

  async getVisitorStats(siteId: string, dateFrom: string, dateTo: string): Promise<ApiResponse<VisitorStats>> {
    await delay(300)
    const visitors = mockVisitors.filter(v => v.siteId === siteId && inDateRange(v.createdAt, dateFrom, dateTo))
    const checkedIn = visitors.filter(v => v.status === 'checked_in').length
    const checkedOut = visitors.filter(v => v.status === 'checked_out').length
    const preRegistered = visitors.filter(v => v.status === 'pre_registered').length

    const durations = visitors
      .filter(v => v.checkInAt && v.checkOutAt)
      .map(v => (new Date(v.checkOutAt!).getTime() - new Date(v.checkInAt!).getTime()) / 60000)

    const stats: VisitorStats = {
      totalVisitors: visitors.length,
      checkedIn,
      checkedOut,
      preRegistered,
      avgVisitDurationMinutes: durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : 0,
      peakHour: '10:00',
      visitorsByDay: lastNDays(7, [12, 18, 15, 22, 19, 25, 8]),
      visitorsByPurpose: [
        { purpose: 'Reunión de trabajo', count: 45 },
        { purpose: 'Entrega/Recogida', count: 28 },
        { purpose: 'Mantenimiento', count: 15 },
        { purpose: 'Auditoría', count: 12 },
        { purpose: 'Visita comercial', count: 20 },
        { purpose: 'Entrevista', count: 8 },
        { purpose: 'Otro', count: 12 },
      ],
      visitorsByHost: [
        { hostId: 'user-4', hostName: 'Ana Torres', count: 38 },
        { hostId: 'user-5', hostName: 'Carlos Ramírez', count: 22 },
        { hostId: 'user-6', hostName: 'Luis Herrera', count: 15 },
      ],
    }
    return { success: true, data: stats }
  },

  async getAuditLogs(siteId: string, page = 1, pageSize = 50): Promise<ApiResponse<PaginatedResponse<AuditLog>>> {
    await delay(250)
    const logs = mockAuditLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    const total = logs.length
    const start = (page - 1) * pageSize
    const data = logs.slice(start, start + pageSize)
    return { success: true, data: { data, total, page, pageSize, totalPages: Math.ceil(total / pageSize) } }
  },
}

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