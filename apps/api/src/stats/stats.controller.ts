import { BadRequestException, Controller, Get, Param, Query } from '@nestjs/common'
import { StatsService } from './stats.service'

@Controller('sites/:siteId/stats')
export class StatsController {
  constructor(private readonly stats: StatsService) {}

  @Get()
  get(
    @Param('siteId') siteId: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    if (!dateFrom || !dateTo) {
      throw new BadRequestException({ code: 'VALIDATION', message: 'dateFrom y dateTo son requeridos' })
    }
    return this.stats.getStats(siteId, dateFrom, dateTo)
  }
}
