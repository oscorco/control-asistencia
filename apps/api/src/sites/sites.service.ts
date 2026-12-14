import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class SitesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.site.findMany({ orderBy: { name: 'asc' } })
  }

  async findOne(id: string) {
    const site = await this.prisma.site.findUnique({ where: { id } })
    if (!site) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Sede no encontrada' })
    return site
  }

  async create(data: Record<string, unknown>) {
    if (!data.name || !data.address || !data.city || !data.timezone) {
      throw new BadRequestException({
        code: 'VALIDATION',
        message: 'Nombre, dirección, ciudad y zona horaria son obligatorios',
      })
    }
    const defaultSettings = {
      requirePhoto: true,
      requireDocument: true,
      maxVisitDurationHours: 8,
      autoCheckoutEnabled: true,
      autoCheckoutTime: '18:00',
      dataRetentionDays: 365,
      notifyHostOnArrival: true,
      notifyHostOnDeparture: true,
      badgePrintingEnabled: true,
    }
    return this.prisma.site.create({
      data: {
        name: data.name as string,
        address: data.address as string,
        city: data.city as string,
        timezone: data.timezone as string,
        accessControlEnabled: (data.accessControlEnabled as boolean | undefined) ?? true,
        settings: (data.settings as object | undefined) ?? defaultSettings,
      },
    })
  }

  async update(id: string, data: Record<string, unknown>) {
    await this.findOne(id)
    return this.prisma.site.update({
      where: { id },
      data: {
        name: data.name as string | undefined,
        address: data.address as string | undefined,
        city: data.city as string | undefined,
        timezone: data.timezone as string | undefined,
        accessControlEnabled: data.accessControlEnabled as boolean | undefined,
        settings: data.settings as object | undefined,
      },
    })
  }

  async remove(id: string) {
    await this.findOne(id)
    const [visitors, devices, preRegs, logs] = await Promise.all([
      this.prisma.visitor.count({ where: { siteId: id } }),
      this.prisma.accessDevice.count({ where: { siteId: id } }),
      this.prisma.preRegistration.count({ where: { siteId: id } }),
      this.prisma.accessLog.count({ where: { siteId: id } }),
    ])
    if (visitors + devices + preRegs + logs > 0) {
      throw new BadRequestException({
        code: 'SITE_NOT_EMPTY',
        message: 'La sede tiene datos asociados (visitantes, dispositivos, pre-registros o accesos). Elimínelos antes de borrar la sede.',
      })
    }
    await this.prisma.site.delete({ where: { id } })
    return { id }
  }
}
