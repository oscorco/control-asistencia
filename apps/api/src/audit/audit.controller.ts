import { Controller, Get, Param, Query } from '@nestjs/common'
import { AuditService } from './audit.service'
import { Roles } from '../common/roles.decorator'

@Controller('sites/:siteId/audit-logs')
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  @Roles('admin', 'security')
  list(@Param('siteId') _siteId: string, @Query('page') page?: string, @Query('pageSize') pageSize?: string) {
    return this.audit.list(page, pageSize)
  }
}
