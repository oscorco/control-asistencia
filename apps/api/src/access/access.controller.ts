import { Controller, Get, Param, Query } from '@nestjs/common'
import { AccessService } from './access.service'

@Controller('sites/:siteId')
export class AccessController {
  constructor(private readonly access: AccessService) {}

  @Get('devices')
  devices(@Param('siteId') siteId: string) {
    return this.access.getDevices(siteId)
  }

  @Get('access-logs')
  logs(
    @Param('siteId') siteId: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.access.getAccessLogs(siteId, page, pageSize)
  }
}
