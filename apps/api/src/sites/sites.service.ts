import { Injectable, NotFoundException } from '@nestjs/common'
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
}
