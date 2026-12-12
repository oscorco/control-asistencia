import { Injectable, NotFoundException } from '@nestjs/common'
import type { User as SharedUser } from '@visitapp/shared'
import { PrismaService } from '../prisma/prisma.service'

type UserWithSites = {
  id: string
  email: string
  name: string
  role: SharedUser['role']
  avatarUrl: string | null
  createdAt: Date
  updatedAt: Date
  sites: { id: string }[]
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /** Mapea el registro de Prisma al contrato compartido (sin passwordHash). */
  static toUser(u: UserWithSites): SharedUser {
    return {
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      avatarUrl: u.avatarUrl ?? undefined,
      siteIds: u.sites.map(s => s.id),
      createdAt: u.createdAt.toISOString(),
      updatedAt: u.updatedAt.toISOString(),
    }
  }

  async findAll(siteId?: string): Promise<SharedUser[]> {
    const users = await this.prisma.user.findMany({
      where: siteId ? { sites: { some: { id: siteId } } } : undefined,
      include: { sites: { select: { id: true } } },
      orderBy: { createdAt: 'asc' },
    })
    return users.map(UsersService.toUser)
  }

  async findOne(id: string): Promise<SharedUser> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { sites: { select: { id: true } } },
    })
    if (!user) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Usuario no encontrado' })
    return UsersService.toUser(user)
  }

  /** Uso interno de Auth: incluye el hash de contraseña. */
  async findByEmailWithSecret(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
      include: { sites: { select: { id: true } } },
    })
  }

  async findByIdWithSites(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      include: { sites: { select: { id: true } } },
    })
  }
}
