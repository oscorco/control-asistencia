import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { parsePage, paginate } from '../common/pagination'

@Injectable()
export class AccessService {
  constructor(private readonly prisma: PrismaService) {}

  async getDevices(siteId: string) {
    return this.prisma.accessDevice.findMany({ where: { siteId }, orderBy: { name: 'asc' } })
  }

  async getAccessLogs(siteId: string, page?: string, pageSize?: string) {
    const params = parsePage(page, pageSize, 50)
    const [data, total] = await Promise.all([
      this.prisma.accessLog.findMany({
        where: { siteId },
        orderBy: { timestamp: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
      this.prisma.accessLog.count({ where: { siteId } }),
    ])
    return paginate(data, total, params)
  }
}
