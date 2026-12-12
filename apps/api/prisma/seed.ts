import { PrismaClient } from '@prisma/client'
import * as argon2 from 'argon2'

const prisma = new PrismaClient()

// Contraseña de todos los usuarios sembrados (sólo desarrollo).
const SEED_PASSWORD = process.env.SEED_PASSWORD || 'Password123!'

// Helpers de fecha relativos a hoy, para que el Dashboard muestre datos.
const at = (daysAgo: number, h: number, m = 0) => {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  d.setHours(h, m, 0, 0)
  return d
}
const hoursFromNow = (h: number) => new Date(Date.now() + h * 3600_000)

async function main() {
  // Limpieza en orden de dependencias.
  await prisma.accessLog.deleteMany()
  await prisma.auditLog.deleteMany()
  await prisma.notification.deleteMany()
  await prisma.visitor.deleteMany()
  await prisma.preRegistration.deleteMany()
  await prisma.accessDevice.deleteMany()
  await prisma.user.deleteMany()
  await prisma.site.deleteMany()

  const passwordHash = await argon2.hash(SEED_PASSWORD)

  // --- Sedes ---
  await prisma.site.createMany({
    data: [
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
    ],
  })

  // --- Usuarios (con sedes asociadas) ---
  const users: Array<{ id: string; email: string; name: string; role: any; sites: string[] }> = [
    { id: 'user-1', email: 'admin@empresa.com', name: 'Carlos Rodríguez', role: 'admin', sites: ['site-1', 'site-2', 'site-3'] },
    { id: 'user-2', email: 'recepcion@empresa.com', name: 'María González', role: 'receptionist', sites: ['site-1'] },
    { id: 'user-3', email: 'seguridad@empresa.com', name: 'José Martínez', role: 'security', sites: ['site-1', 'site-2'] },
    { id: 'user-4', email: 'ana.torres@empresa.com', name: 'Ana Torres', role: 'host', sites: ['site-1'] },
    { id: 'user-5', email: 'carlos.ramirez@empresa.com', name: 'Carlos Ramírez', role: 'host', sites: ['site-2'] },
  ]
  for (const u of users) {
    await prisma.user.create({
      data: {
        id: u.id,
        email: u.email,
        name: u.name,
        role: u.role,
        passwordHash,
        sites: { connect: u.sites.map(id => ({ id })) },
      },
    })
  }

  // --- Pre-registros ---
  await prisma.preRegistration.createMany({
    data: [
      { id: 'pre-1', siteId: 'site-1', visitorFirstName: 'Juan', visitorLastName: 'Pérez', visitorEmail: 'juan.perez@proveedor.com', visitorPhone: '+57 300 123 4567', visitorDocumentType: 'CC', visitorDocumentNumber: '1234567890', visitorCompany: 'Tech Solutions SAS', visitorPosition: 'Ingeniero Senior', purpose: 'Reunión técnica proyecto Alpha', hostId: 'user-4', hostName: 'Ana Torres', hostEmail: 'ana.torres@empresa.com', expectedAt: at(0, 9), expiresAt: at(0, 18), status: 'used', qrCode: 'VIS-001-ABC123', createdBy: 'user-4' },
      { id: 'pre-2', siteId: 'site-1', visitorFirstName: 'María', visitorLastName: 'López', visitorEmail: 'maria.lopez@consultora.com', visitorPhone: '+57 310 987 6543', visitorDocumentType: 'CC', visitorDocumentNumber: '0987654321', visitorCompany: 'Consultora Integral', visitorPosition: 'Gerente de Proyectos', purpose: 'Auditoría interna Q4', hostId: 'user-4', hostName: 'Ana Torres', hostEmail: 'ana.torres@empresa.com', expectedAt: at(0, 10), expiresAt: at(0, 19), status: 'used', qrCode: 'VIS-002-DEF456', createdBy: 'user-4' },
      { id: 'pre-3', siteId: 'site-1', visitorFirstName: 'Andrés', visitorLastName: 'Ruiz', visitorEmail: 'andres.ruiz@proveedor.com', visitorPhone: '+57 312 444 5566', visitorDocumentType: 'CC', visitorDocumentNumber: '9988776655', visitorCompany: 'Suministros Office', visitorPosition: 'Ejecutivo de Cuentas', purpose: 'Entrega de suministros de oficina', hostId: 'user-4', hostName: 'Ana Torres', hostEmail: 'ana.torres@empresa.com', expectedAt: hoursFromNow(2), expiresAt: hoursFromNow(6), status: 'pending', qrCode: 'VIS-005-MNO345', createdBy: 'user-4' },
      { id: 'pre-4', siteId: 'site-2', visitorFirstName: 'Sofía', visitorLastName: 'Vargas', visitorEmail: 'sofia.vargas@auditoria.com', visitorPhone: '+57 318 777 8899', visitorDocumentType: 'CC', visitorDocumentNumber: '3344556677', visitorCompany: 'Auditores Asociados', visitorPosition: 'Auditora Senior', purpose: 'Auditoría financiera anual', hostId: 'user-5', hostName: 'Carlos Ramírez', hostEmail: 'carlos.ramirez@empresa.com', expectedAt: at(-1, 8), expiresAt: at(-1, 17), status: 'pending', qrCode: 'VIS-006-PQR678', createdBy: 'user-5' },
    ],
  })

  // --- Visitantes ---
  await prisma.visitor.createMany({
    data: [
      { id: 'vis-1', preRegistrationId: 'pre-1', siteId: 'site-1', firstName: 'Juan', lastName: 'Pérez', email: 'juan.perez@proveedor.com', phone: '+57 300 123 4567', documentType: 'CC', documentNumber: '1234567890', photoUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Juan', company: 'Tech Solutions SAS', position: 'Ingeniero Senior', purpose: 'Reunión técnica proyecto Alpha', hostId: 'user-4', hostName: 'Ana Torres', hostEmail: 'ana.torres@empresa.com', status: 'checked_in', checkInAt: at(0, 9, 15), expectedAt: at(0, 9), badgeNumber: 'V-001', qrCode: 'VIS-001-ABC123', createdBy: 'user-4' },
      { id: 'vis-2', preRegistrationId: 'pre-2', siteId: 'site-1', firstName: 'María', lastName: 'López', email: 'maria.lopez@consultora.com', phone: '+57 310 987 6543', documentType: 'CC', documentNumber: '0987654321', photoUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Maria', company: 'Consultora Integral', position: 'Gerente de Proyectos', purpose: 'Auditoría interna Q4', hostId: 'user-4', hostName: 'Ana Torres', hostEmail: 'ana.torres@empresa.com', status: 'checked_in', checkInAt: at(0, 10, 30), expectedAt: at(0, 10), badgeNumber: 'V-002', qrCode: 'VIS-002-DEF456', createdBy: 'user-4' },
      { id: 'vis-3', siteId: 'site-1', firstName: 'Pedro', lastName: 'García', phone: '+57 315 555 0123', documentType: 'CC', documentNumber: '1122334455', company: 'Mantenimiento Express', position: 'Técnico HVAC', purpose: 'Mantenimiento preventivo aires acondicionados', hostId: 'user-4', hostName: 'Ana Torres', hostEmail: 'ana.torres@empresa.com', status: 'checked_out', checkInAt: at(0, 7), checkOutAt: at(0, 11, 30), badgeNumber: 'V-003', qrCode: 'VIS-003-GHI789', createdBy: 'user-2' },
      { id: 'vis-4', siteId: 'site-2', firstName: 'Laura', lastName: 'Martínez', email: 'laura.martinez@cliente.com', phone: '+57 320 111 2233', documentType: 'CC', documentNumber: '5566778899', photoUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Laura', company: 'Cliente Mayorista', position: 'Directora Comercial', purpose: 'Visita comercial - Renovación contrato', hostId: 'user-5', hostName: 'Carlos Ramírez', hostEmail: 'carlos.ramirez@empresa.com', status: 'checked_in', checkInAt: at(0, 11), expectedAt: at(0, 11), badgeNumber: 'V-004', qrCode: 'VIS-004-JKL012', createdBy: 'user-5' },
    ],
  })

  // --- Dispositivos ---
  await prisma.accessDevice.createMany({
    data: [
      { id: 'dev-1', siteId: 'site-1', name: 'Torniquete Principal', type: 'turnstile', location: 'Lobby Principal', ipAddress: '192.168.1.100', status: 'online', lastSeenAt: new Date(), config: {} },
      { id: 'dev-2', siteId: 'site-1', name: 'Puerta Trasera', type: 'door', location: 'Área de Cargas', ipAddress: '192.168.1.101', status: 'online', lastSeenAt: new Date(), config: {} },
      { id: 'dev-3', siteId: 'site-2', name: 'Recepción Medellín', type: 'kiosk', location: 'Recepción Piso 1', ipAddress: '192.168.2.100', status: 'online', lastSeenAt: new Date(), config: {} },
      { id: 'dev-4', siteId: 'site-3', name: 'Kiosco Cali', type: 'kiosk', location: 'Entrada Principal', ipAddress: '192.168.3.100', status: 'offline', lastSeenAt: at(0, 8), config: {} },
    ],
  })

  // --- Logs de acceso ---
  await prisma.accessLog.createMany({
    data: [
      { id: 'acc-1', visitorId: 'vis-1', siteId: 'site-1', deviceId: 'dev-1', deviceName: 'Torniquete Principal', direction: 'entry', method: 'qr', timestamp: at(0, 9, 15), success: true },
      { id: 'acc-2', visitorId: 'vis-2', siteId: 'site-1', deviceId: 'dev-1', deviceName: 'Torniquete Principal', direction: 'entry', method: 'qr', timestamp: at(0, 10, 30), success: true },
      { id: 'acc-3', visitorId: 'vis-3', siteId: 'site-1', deviceId: 'dev-2', deviceName: 'Puerta Trasera', direction: 'entry', method: 'manual', timestamp: at(0, 7), success: true },
      { id: 'acc-4', visitorId: 'vis-3', siteId: 'site-1', deviceId: 'dev-2', deviceName: 'Puerta Trasera', direction: 'exit', method: 'manual', timestamp: at(0, 11, 30), success: true },
      { id: 'acc-5', visitorId: 'vis-4', siteId: 'site-2', deviceId: 'dev-3', deviceName: 'Recepción Medellín', direction: 'entry', method: 'qr', timestamp: at(0, 11), success: true },
    ],
  })

  // --- Notificaciones ---
  await prisma.notification.createMany({
    data: [
      { id: 'not-1', type: 'visitor_arrived', recipientId: 'user-4', recipientEmail: 'ana.torres@empresa.com', subject: 'Su visitante ha llegado', message: 'Juan Pérez de Tech Solutions SAS ha llegado.', status: 'sent', sentAt: at(0, 9, 15), metadata: { visitorId: 'vis-1' } },
      { id: 'not-2', type: 'visitor_arrived', recipientId: 'user-4', recipientEmail: 'ana.torres@empresa.com', subject: 'Su visitante ha llegado', message: 'María López de Consultora Integral ha llegado.', status: 'sent', sentAt: at(0, 10, 30), metadata: { visitorId: 'vis-2' } },
      { id: 'not-3', type: 'visitor_arrived', recipientId: 'user-5', recipientEmail: 'carlos.ramirez@empresa.com', subject: 'Su visitante ha llegado', message: 'Laura Martínez de Cliente Mayorista ha llegado.', status: 'sent', sentAt: at(0, 11), metadata: { visitorId: 'vis-4' } },
    ],
  })

  // --- Auditoría ---
  await prisma.auditLog.createMany({
    data: [
      { id: 'aud-1', userId: 'user-4', userName: 'Ana Torres', action: 'create', resource: 'pre_registration', resourceId: 'pre-3', details: { visitorName: 'Andrés Ruiz' }, ipAddress: '192.168.1.50', userAgent: 'seed', timestamp: at(0, 8) },
      { id: 'aud-2', userId: 'user-2', userName: 'María González', action: 'check_in', resource: 'visitor', resourceId: 'vis-3', details: { method: 'manual' }, ipAddress: '192.168.1.51', userAgent: 'seed', timestamp: at(0, 7) },
      { id: 'aud-3', userId: 'user-2', userName: 'María González', action: 'check_out', resource: 'visitor', resourceId: 'vis-3', details: { method: 'manual' }, ipAddress: '192.168.1.51', userAgent: 'seed', timestamp: at(0, 11, 30) },
    ],
  })

  console.log(`Seed completado. Usuarios: ${users.map(u => u.email).join(', ')} — contraseña: ${SEED_PASSWORD}`)
}

main()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
