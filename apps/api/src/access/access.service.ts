import { Injectable, NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { PrismaService } from '../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import { parsePage, paginate } from '../common/pagination'
import { AuthUser } from '../common/current-user.decorator'
import { CreateDeviceDto, UpdateDeviceDto } from './dto'

@Injectable()
export class AccessService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async getDevices(siteId: string) {
    return this.prisma.accessDevice.findMany({ where: { siteId }, orderBy: { name: 'asc' } })
  }

  async createDevice(siteId: string, dto: CreateDeviceDto, user: AuthUser) {
    const device = await this.prisma.accessDevice.create({
      data: {
        siteId,
        name: dto.name,
        type: dto.type as Prisma.AccessDeviceCreateInput['type'],
        location: dto.location,
        ipAddress: dto.ipAddress || null,
        status: (dto.status ?? 'offline') as Prisma.AccessDeviceCreateInput['status'],
        config: (dto.config ?? {}) as object,
      },
    })
    await this.audit.record({
      userId: user.sub,
      userName: user.email,
      action: 'create',
      resource: 'device',
      resourceId: device.id,
      details: { name: device.name },
    })
    return device
  }

  async updateDevice(id: string, dto: UpdateDeviceDto, user: AuthUser) {
    await this.ensureDevice(id)
    const data: Prisma.AccessDeviceUpdateInput = {}
    if (dto.name !== undefined) data.name = dto.name
    if (dto.type !== undefined) data.type = dto.type as Prisma.AccessDeviceUpdateInput['type']
    if (dto.location !== undefined) data.location = dto.location
    if (dto.ipAddress !== undefined) data.ipAddress = dto.ipAddress || null
    if (dto.status !== undefined) data.status = dto.status as Prisma.AccessDeviceUpdateInput['status']
    if (dto.config !== undefined) data.config = dto.config as object

    const device = await this.prisma.accessDevice.update({ where: { id }, data })
    await this.audit.record({
      userId: user.sub,
      userName: user.email,
      action: 'update',
      resource: 'device',
      resourceId: id,
    })
    return device
  }

  async deleteDevice(id: string, user: AuthUser) {
    await this.ensureDevice(id)
    await this.prisma.accessDevice.delete({ where: { id } })
    await this.audit.record({
      userId: user.sub,
      userName: user.email,
      action: 'delete',
      resource: 'device',
      resourceId: id,
    })
    return { id }
  }

  /** "Probar" el dispositivo: registra un heartbeat (en línea + última conexión ahora). */
  async testDevice(id: string, user: AuthUser) {
    await this.ensureDevice(id)
    const device = await this.prisma.accessDevice.update({
      where: { id },
      data: { status: 'online', lastSeenAt: new Date() },
    })
    await this.audit.record({
      userId: user.sub,
      userName: user.email,
      action: 'test',
      resource: 'device',
      resourceId: id,
    })
    return device
  }

  async getAccessLogs(siteId: string, page?: string, pageSize?: string) {
    const params = parsePage(page, pageSize, 50)
    const [data, total] = await Promise.all([
      this.prisma.accessLog.findMany({
        where: { siteId },
        orderBy: { timestamp: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        include: { visitor: { select: { firstName: true, lastName: true } } },
      }),
      this.prisma.accessLog.count({ where: { siteId } }),
    ])
    const mapped = data.map(({ visitor, ...log }) => ({
      ...log,
      visitorName: visitor ? `${visitor.firstName} ${visitor.lastName}` : null,
    }))
    return paginate(mapped, total, params)
  }

  private async ensureDevice(id: string) {
    const device = await this.prisma.accessDevice.findUnique({ where: { id } })
    if (!device) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Dispositivo no encontrado' })
    return device
  }
}
