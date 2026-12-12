import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { parsePage, paginate, PageParams } from '../common/pagination'

type AuditInput = {
  userId: string
  userName: string
  action: string
  resource: string
  resourceId: string
  details?: Record<string, unknown>
  ipAddress?: string
  userAgent?: string
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  /** Registro append-only de auditoría (Ley 1581 / Circular 007). */
  async record(input: AuditInput): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        userId: input.userId,
        userName: input.userName,
        action: input.action,
        resource: input.resource,
        resourceId: input.resourceId,
        details: (input.details ?? {}) as object,
        ipAddress: input.ipAddress ?? 'unknown',
        userAgent: input.userAgent ?? 'unknown',
      },
    })
  }

  async list(page?: string, pageSize?: string) {
    const params: PageParams = parsePage(page, pageSize, 50)
    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        orderBy: { timestamp: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
      this.prisma.auditLog.count(),
    ])
    return paginate(data, total, params)
  }
}
