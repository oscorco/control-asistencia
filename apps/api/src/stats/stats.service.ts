import { Injectable } from '@nestjs/common'
import type { VisitorStats } from '@visitapp/shared'
import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class StatsService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats(siteId: string, dateFrom: string, dateTo: string): Promise<VisitorStats> {
    const from = new Date(`${dateFrom.slice(0, 10)}T00:00:00.000Z`)
    const to = new Date(`${dateTo.slice(0, 10)}T23:59:59.999Z`)

    const visitors = await this.prisma.visitor.findMany({
      where: { siteId, createdAt: { gte: from, lte: to } },
    })

    const checkedIn = visitors.filter(v => v.status === 'checked_in').length
    const checkedOut = visitors.filter(v => v.status === 'checked_out').length
    const preRegistered = visitors.filter(v => v.status === 'pre_registered').length

    const durations = visitors
      .filter(v => v.checkInAt && v.checkOutAt)
      .map(v => (v.checkOutAt!.getTime() - v.checkInAt!.getTime()) / 60000)
    const avgVisitDurationMinutes = durations.length
      ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
      : 0

    // Hora pico por entradas.
    const hourCounts = new Map<number, number>()
    for (const v of visitors) {
      if (v.checkInAt) {
        const h = v.checkInAt.getHours()
        hourCounts.set(h, (hourCounts.get(h) ?? 0) + 1)
      }
    }
    const peakHourNum = [...hourCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
    const peakHour = peakHourNum != null ? `${String(peakHourNum).padStart(2, '0')}:00` : '—'

    // Últimos 7 días del rango.
    const visitorsByDay: { date: string; count: number }[] = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date(to)
      d.setDate(d.getDate() - i)
      const key = d.toISOString().slice(0, 10)
      visitorsByDay.push({
        date: key,
        count: visitors.filter(v => v.createdAt.toISOString().slice(0, 10) === key).length,
      })
    }

    const byPurpose = new Map<string, number>()
    for (const v of visitors) byPurpose.set(v.purpose, (byPurpose.get(v.purpose) ?? 0) + 1)
    const visitorsByPurpose = [...byPurpose.entries()]
      .map(([purpose, count]) => ({ purpose, count }))
      .sort((a, b) => b.count - a.count)

    const byHost = new Map<string, { hostName: string; count: number }>()
    for (const v of visitors) {
      const cur = byHost.get(v.hostId) ?? { hostName: v.hostName, count: 0 }
      cur.count += 1
      byHost.set(v.hostId, cur)
    }
    const visitorsByHost = [...byHost.entries()]
      .map(([hostId, { hostName, count }]) => ({ hostId, hostName, count }))
      .sort((a, b) => b.count - a.count)

    return {
      totalVisitors: visitors.length,
      checkedIn,
      checkedOut,
      preRegistered,
      avgVisitDurationMinutes,
      peakHour,
      visitorsByDay,
      visitorsByPurpose,
      visitorsByHost,
    }
  }
}
