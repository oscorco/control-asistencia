import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common'
import { VisitorsService } from './visitors.service'
import { CheckInDto } from './dto'
import { Roles } from '../common/roles.decorator'
import { CurrentUser, AuthUser } from '../common/current-user.decorator'

@Controller()
export class VisitorsController {
  constructor(private readonly visitors: VisitorsService) {}

  @Get('sites/:siteId/visitors')
  list(
    @Param('siteId') siteId: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('status') status?: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
    @Query('hostId') hostId?: string,
    @Query('search') search?: string,
  ) {
    return this.visitors.list(siteId, { page, pageSize, status, dateFrom, dateTo, hostId, search })
  }

  @Get('visitors/:id')
  findOne(@Param('id') id: string) {
    return this.visitors.findOne(id)
  }

  @Post('sites/:siteId/visitors/check-in')
  @Roles('admin', 'receptionist', 'security')
  checkIn(@Param('siteId') siteId: string, @Body() dto: CheckInDto, @CurrentUser() user: AuthUser) {
    return this.visitors.checkIn(siteId, dto, user)
  }

  @Post('visitors/:id/check-out')
  @Roles('admin', 'receptionist', 'security')
  checkOut(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.visitors.checkOut(id, user)
  }
}
