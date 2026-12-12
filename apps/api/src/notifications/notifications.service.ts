import { Injectable, NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { PrismaService } from '../prisma/prisma.service'

type NotifyInput = {
  type: string
  recipientId: string
  recipientEmail: string
  subject: string
  message: string
  metadata?: Record<string, unknown>
}

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Crea una notificación. No lanza: no debe tumbar la operación que la dispara. */
  async notify(input: NotifyInput): Promise<void> {
    try {
      await this.prisma.notification.create({
        data: {
          type: input.type as Prisma.NotificationCreateInput['type'],
          recipientId: input.recipientId,
          recipientEmail: input.recipientEmail,
          subject: input.subject,
          message: input.message,
          status: 'pending',
          metadata: (input.metadata ?? {}) as object,
        },
      })
    } catch {
      /* ignore */
    }
  }

  async listForUser(userId: string) {
    return this.prisma.notification.findMany({
      where: { recipientId: userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    })
  }

  async markRead(id: string, userId: string) {
    const n = await this.prisma.notification.findUnique({ where: { id } })
    if (!n || n.recipientId !== userId) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Notificación no encontrada' })
    }
    return this.prisma.notification.update({
      where: { id },
      data: { status: 'sent', sentAt: new Date() },
    })
  }
}
