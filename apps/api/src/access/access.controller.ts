import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common'
import { AccessService } from './access.service'
import { CreateDeviceDto, UpdateDeviceDto } from './dto'
import { Roles } from '../common/roles.decorator'
import { CurrentUser, AuthUser } from '../common/current-user.decorator'

@Controller()
export class AccessController {
  constructor(private readonly access: AccessService) {}

  @Get('sites/:siteId/devices')
  devices(@Param('siteId') siteId: string) {
    return this.access.getDevices(siteId)
  }

  @Post('sites/:siteId/devices')
  @Roles('admin')
  createDevice(@Param('siteId') siteId: string, @Body() dto: CreateDeviceDto, @CurrentUser() user: AuthUser) {
    return this.access.createDevice(siteId, dto, user)
  }

  @Patch('devices/:id')
  @Roles('admin')
  updateDevice(@Param('id') id: string, @Body() dto: UpdateDeviceDto, @CurrentUser() user: AuthUser) {
    return this.access.updateDevice(id, dto, user)
  }

  @Delete('devices/:id')
  @Roles('admin')
  deleteDevice(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.access.deleteDevice(id, user)
  }

  @Post('devices/:id/test')
  @Roles('admin', 'security')
  testDevice(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.access.testDevice(id, user)
  }

  @Get('sites/:siteId/access-logs')
  logs(
    @Param('siteId') siteId: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.access.getAccessLogs(siteId, page, pageSize)
  }
}
