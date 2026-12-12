import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common'
import { PreRegistrationsService } from './preregistrations.service'
import { CreatePreRegistrationDto, UpdatePreRegistrationDto } from './dto'
import { Roles } from '../common/roles.decorator'
import { CurrentUser, AuthUser } from '../common/current-user.decorator'

@Controller()
export class PreRegistrationsController {
  constructor(private readonly preRegs: PreRegistrationsService) {}

  @Get('sites/:siteId/preregistrations')
  list(
    @Param('siteId') siteId: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.preRegs.list(siteId, page, pageSize)
  }

  @Post('sites/:siteId/preregistrations')
  @Roles('admin', 'receptionist', 'host')
  create(
    @Param('siteId') siteId: string,
    @Body() dto: CreatePreRegistrationDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.preRegs.create(siteId, dto, user)
  }

  @Patch('preregistrations/:id')
  @Roles('admin', 'receptionist', 'host')
  update(@Param('id') id: string, @Body() dto: UpdatePreRegistrationDto, @CurrentUser() user: AuthUser) {
    return this.preRegs.update(id, dto, user)
  }

  @Delete('preregistrations/:id')
  @HttpCode(200)
  @Roles('admin', 'receptionist', 'host')
  cancel(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.preRegs.cancel(id, user)
  }
}
