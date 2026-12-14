import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { PrismaService } from '../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import { NotificationsService } from '../notifications/notifications.service'
import { MailService } from '../mail/mail.service'
import { parsePage, paginate } from '../common/pagination'
import { AuthUser } from '../common/current-user.decorator'
import { CheckInDto, UpdateVisitorDto } from './dto'

/** Formatea la hora de ingreso en la zona horaria de la sede. */
function formatCheckInTime(date: Date | null, timeZone?: string | null): string {
  const d = date ?? new Date()
  try {
    return new Intl.DateTimeFormat('es-CO', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: timeZone || 'America/Bogota',
    }).format(d)
  } catch {
    return d.toISOString()
  }
}

type ListQuery = {
  page?: string
  pageSize?: string
  status?: string
  dateFrom?: string
  dateTo?: string
  hostId?: string
  search?: string
}

@Injectable()
export class VisitorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly mail: MailService,
  ) {}

  async list(siteId: string, q: ListQuery) {
    const params = parsePage(q.page, q.pageSize, 20)
    const where: Prisma.VisitorWhereInput = { siteId }

    if (q.status) where.status = q.status as Prisma.VisitorWhereInput['status']
    if (q.hostId) where.hostId = q.hostId
    if (q.dateFrom || q.dateTo) {
      where.createdAt = {}
      if (q.dateFrom) (where.createdAt as Prisma.DateTimeFilter).gte = new Date(`${q.dateFrom}T00:00:00.000Z`)
      if (q.dateTo) (where.createdAt as Prisma.DateTimeFilter).lte = new Date(`${q.dateTo}T23:59:59.999Z`)
    }
    if (q.search) {
      where.OR = [
        { firstName: { contains: q.search } },
        { lastName: { contains: q.search } },
        { documentNumber: { contains: q.search } },
        { company: { contains: q.search } },
      ]
    }

    const [data, total] = await Promise.all([
      this.prisma.visitor.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
      this.prisma.visitor.count({ where }),
    ])
    return paginate(data, total, params)
  }

  async findOne(id: string) {
    const visitor = await this.prisma.visitor.findUnique({ where: { id } })
    if (!visitor) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Visitante no encontrado' })
    return visitor
  }

  async checkIn(siteId: string, dto: CheckInDto, user: AuthUser) {
    const now = new Date()
    const count = await this.prisma.visitor.count({ where: { siteId } })
    const badgeNumber = `V-${String(count + 1).padStart(3, '0')}`

    const base = dto.preRegistrationId
      ? await this.fromPreRegistration(siteId, dto.preRegistrationId)
      : await this.fromManual(siteId, dto)

    const visitor = await this.prisma.visitor.create({
      data: {
        ...base,
        siteId,
        status: 'checked_in',
        checkInAt: now,
        badgeNumber,
        createdBy: user.sub,
      },
    })

    await this.prisma.accessLog.create({
      data: {
        visitorId: visitor.id,
        siteId,
        deviceName: 'Kiosco Recepción',
        direction: 'entry',
        method: dto.preRegistrationId ? 'qr' : 'manual',
        success: true,
      },
    })
    await this.audit.record({
      userId: user.sub,
      userName: user.email,
      action: 'check_in',
      resource: 'visitor',
      resourceId: visitor.id,
      details: { method: dto.preRegistrationId ? 'qr' : 'manual' },
    })

    const site = await this.prisma.site.findUnique({ where: { id: siteId } })
    const settings = (site?.settings ?? {}) as Record<string, unknown>
    const siteName = site?.name ?? 'VisitApp'
    const visitorName = `${visitor.firstName} ${visitor.lastName}`
    if (settings.notifyHostOnArrival) {
      await this.notifications.notify({
        type: 'visitor_arrived',
        recipientId: visitor.hostId,
        recipientEmail: visitor.hostEmail,
        subject: `${visitorName} ha llegado`,
        message: `${visitorName}${visitor.company ? ` (${visitor.company})` : ''} ingresó. Motivo: ${visitor.purpose}.`,
        metadata: { visitorId: visitor.id, badgeNumber: visitor.badgeNumber },
      })
      // Aviso por correo al anfitrión (mismo interruptor que la notificación in-app).
      void this.mail.sendHostArrival(visitor.hostEmail, {
        hostName: visitor.hostName,
        visitorName,
        company: visitor.company,
        purpose: visitor.purpose,
        siteName,
        badgeNumber: visitor.badgeNumber,
        checkInTime: formatCheckInTime(visitor.checkInAt, site?.timezone),
      })
    }

    // Correo al visitante con su QR para registrar la salida.
    if (visitor.email && visitor.qrCode) {
      void this.mail.sendVisitorQr(visitor.email, { visitorName, siteName, qrCode: visitor.qrCode })
    }

    return visitor
  }

  async checkOut(id: string, user: AuthUser) {
    const visitor = await this.prisma.visitor.findUnique({ where: { id } })
    if (!visitor || visitor.status !== 'checked_in') {
      throw new BadRequestException({ code: 'INVALID_STATE', message: 'Visitante no está en estado de check-in' })
    }
    const updated = await this.prisma.visitor.update({
      where: { id },
      data: { status: 'checked_out', checkOutAt: new Date() },
    })
    await this.prisma.accessLog.create({
      data: {
        visitorId: id,
        siteId: visitor.siteId,
        deviceName: 'Kiosco Recepción',
        direction: 'exit',
        method: 'manual',
        success: true,
      },
    })
    await this.audit.record({
      userId: user.sub,
      userName: user.email,
      action: 'check_out',
      resource: 'visitor',
      resourceId: id,
    })

    const site = await this.prisma.site.findUnique({ where: { id: visitor.siteId } })
    const settings = (site?.settings ?? {}) as Record<string, unknown>
    if (settings.notifyHostOnDeparture) {
      await this.notifications.notify({
        type: 'visitor_departed',
        recipientId: visitor.hostId,
        recipientEmail: visitor.hostEmail,
        subject: `${visitor.firstName} ${visitor.lastName} ha salido`,
        message: `${visitor.firstName} ${visitor.lastName} registró su salida.`,
        metadata: { visitorId: id },
      })
    }

    return updated
  }

  async update(id: string, dto: UpdateVisitorDto, user: AuthUser) {
    const visitor = await this.prisma.visitor.findUnique({ where: { id } })
    if (!visitor) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Visitante no encontrado' })

    const data: Prisma.VisitorUpdateInput = {}
    if (dto.firstName !== undefined) data.firstName = dto.firstName
    if (dto.lastName !== undefined) data.lastName = dto.lastName
    if (dto.email !== undefined) data.email = dto.email || null
    if (dto.phone !== undefined) data.phone = dto.phone || null
    if (dto.documentType !== undefined) data.documentType = dto.documentType
    if (dto.documentNumber !== undefined) data.documentNumber = dto.documentNumber
    if (dto.company !== undefined) data.company = dto.company || null
    if (dto.position !== undefined) data.position = dto.position || null
    if (dto.purpose !== undefined) data.purpose = dto.purpose
    if (dto.notes !== undefined) data.notes = dto.notes || null
    if (dto.hostId !== undefined && dto.hostId !== visitor.hostId) {
      const host = await this.prisma.user.findUnique({ where: { id: dto.hostId } })
      if (!host) throw new BadRequestException({ code: 'INVALID_HOST', message: 'Anfitrión no válido' })
      data.host = { connect: { id: host.id } }
      data.hostName = host.name
      data.hostEmail = host.email
    }

    const updated = await this.prisma.visitor.update({ where: { id }, data })
    await this.audit.record({
      userId: user.sub,
      userName: user.email,
      action: 'update',
      resource: 'visitor',
      resourceId: id,
    })
    return updated
  }

  async remove(id: string, user: AuthUser) {
    const visitor = await this.prisma.visitor.findUnique({ where: { id } })
    if (!visitor) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Visitante no encontrado' })
    // Preserva el historial de accesos desvinculando al visitante antes de borrarlo.
    await this.prisma.accessLog.updateMany({ where: { visitorId: id }, data: { visitorId: null } })
    await this.prisma.visitor.delete({ where: { id } })
    await this.audit.record({
      userId: user.sub,
      userName: user.email,
      action: 'delete',
      resource: 'visitor',
      resourceId: id,
      details: { name: `${visitor.firstName} ${visitor.lastName}` },
    })
    return { id }
  }

  private async fromPreRegistration(siteId: string, preRegistrationId: string) {
    const preReg = await this.prisma.preRegistration.findUnique({ where: { id: preRegistrationId } })
    if (!preReg || preReg.status !== 'pending') {
      throw new BadRequestException({ code: 'INVALID_PREREG', message: 'Pre-registro inválido o ya utilizado' })
    }
    await this.prisma.preRegistration.update({ where: { id: preRegistrationId }, data: { status: 'used' } })
    return {
      preRegistrationId,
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
      expectedAt: preReg.expectedAt,
      qrCode: preReg.qrCode,
    }
  }

  private async fromManual(siteId: string, dto: CheckInDto) {
    if (!dto.firstName || !dto.lastName || !dto.documentNumber || !dto.purpose || !dto.hostId) {
      throw new BadRequestException({ code: 'VALIDATION', message: 'Faltan datos obligatorios del visitante' })
    }
    const host = await this.prisma.user.findUnique({ where: { id: dto.hostId } })
    if (!host) throw new BadRequestException({ code: 'INVALID_HOST', message: 'Anfitrión no válido' })
    return {
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email || null,
      phone: dto.phone || null,
      documentType: dto.documentType ?? 'CC',
      documentNumber: dto.documentNumber,
      company: dto.company || null,
      position: dto.position || null,
      purpose: dto.purpose,
      hostId: host.id,
      hostName: host.name,
      hostEmail: host.email,
      qrCode: dto.qrCode || `MAN-${Date.now()}`,
    }
  }
}
