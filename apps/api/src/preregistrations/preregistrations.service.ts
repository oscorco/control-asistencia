import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { randomBytes } from 'crypto'
import type { Prisma } from '@prisma/client'
import { PrismaService } from '../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import { parsePage, paginate } from '../common/pagination'
import { AuthUser } from '../common/current-user.decorator'
import { CreatePreRegistrationDto, UpdatePreRegistrationDto } from './dto'

@Injectable()
export class PreRegistrationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(siteId: string, page?: string, pageSize?: string) {
    const params = parsePage(page, pageSize, 20)
    const [data, total] = await Promise.all([
      this.prisma.preRegistration.findMany({
        where: { siteId },
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
      this.prisma.preRegistration.count({ where: { siteId } }),
    ])
    return paginate(data, total, params)
  }

  async create(siteId: string, dto: CreatePreRegistrationDto, user: AuthUser) {
    const host = await this.prisma.user.findUnique({ where: { id: dto.hostId } })
    if (!host) throw new BadRequestException({ code: 'INVALID_HOST', message: 'Anfitrión no válido' })

    const expectedAt = new Date(dto.expectedAt)
    const expiresAt = dto.expiresAt
      ? new Date(dto.expiresAt)
      : new Date(expectedAt.getTime() + 8 * 60 * 60 * 1000)

    const count = await this.prisma.preRegistration.count()
    const qrCode = `VIS-${String(count + 1).padStart(3, '0')}-${randomBytes(3).toString('hex').toUpperCase()}`

    const preReg = await this.prisma.preRegistration.create({
      data: {
        siteId,
        visitorFirstName: dto.visitorFirstName,
        visitorLastName: dto.visitorLastName,
        visitorEmail: dto.visitorEmail || null,
        visitorPhone: dto.visitorPhone || null,
        visitorDocumentType: dto.visitorDocumentType,
        visitorDocumentNumber: dto.visitorDocumentNumber,
        visitorCompany: dto.visitorCompany || null,
        visitorPosition: dto.visitorPosition || null,
        purpose: dto.purpose,
        hostId: host.id,
        hostName: host.name,
        hostEmail: host.email,
        expectedAt,
        expiresAt,
        status: 'pending',
        qrCode,
        notes: dto.notes || null,
        createdBy: user.sub,
      },
    })
    await this.audit.record({
      userId: user.sub,
      userName: user.email,
      action: 'create',
      resource: 'pre_registration',
      resourceId: preReg.id,
      details: { visitorName: `${dto.visitorFirstName} ${dto.visitorLastName}` },
    })
    return preReg
  }

  async update(id: string, dto: UpdatePreRegistrationDto, user: AuthUser) {
    const preReg = await this.prisma.preRegistration.findUnique({ where: { id } })
    if (!preReg) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Pre-registro no encontrado' })
    if (preReg.status !== 'pending') {
      throw new BadRequestException({ code: 'INVALID_STATE', message: 'Solo se pueden editar pre-registros pendientes' })
    }

    const data: Prisma.PreRegistrationUpdateInput = {}
    if (dto.visitorFirstName !== undefined) data.visitorFirstName = dto.visitorFirstName
    if (dto.visitorLastName !== undefined) data.visitorLastName = dto.visitorLastName
    if (dto.visitorEmail !== undefined) data.visitorEmail = dto.visitorEmail || null
    if (dto.visitorPhone !== undefined) data.visitorPhone = dto.visitorPhone || null
    if (dto.visitorDocumentType !== undefined) data.visitorDocumentType = dto.visitorDocumentType
    if (dto.visitorDocumentNumber !== undefined) data.visitorDocumentNumber = dto.visitorDocumentNumber
    if (dto.visitorCompany !== undefined) data.visitorCompany = dto.visitorCompany || null
    if (dto.visitorPosition !== undefined) data.visitorPosition = dto.visitorPosition || null
    if (dto.purpose !== undefined) data.purpose = dto.purpose
    if (dto.notes !== undefined) data.notes = dto.notes || null
    if (dto.expectedAt !== undefined) data.expectedAt = new Date(dto.expectedAt)
    if (dto.expiresAt !== undefined) data.expiresAt = new Date(dto.expiresAt)
    if (dto.hostId !== undefined && dto.hostId !== preReg.hostId) {
      const host = await this.prisma.user.findUnique({ where: { id: dto.hostId } })
      if (!host) throw new BadRequestException({ code: 'INVALID_HOST', message: 'Anfitrión no válido' })
      data.host = { connect: { id: host.id } }
      data.hostName = host.name
      data.hostEmail = host.email
    }

    const updated = await this.prisma.preRegistration.update({ where: { id }, data })
    await this.audit.record({
      userId: user.sub,
      userName: user.email,
      action: 'update',
      resource: 'pre_registration',
      resourceId: id,
    })
    return updated
  }

  async cancel(id: string, user: AuthUser) {
    const preReg = await this.prisma.preRegistration.findUnique({ where: { id } })
    if (!preReg) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Pre-registro no encontrado' })
    await this.prisma.preRegistration.update({ where: { id }, data: { status: 'cancelled' } })
    await this.audit.record({
      userId: user.sub,
      userName: user.email,
      action: 'cancel',
      resource: 'pre_registration',
      resourceId: id,
    })
  }
}
