import { Body, Controller, Delete, Get, Param, Patch } from '@nestjs/common'
import { SitesService } from './sites.service'
import { Roles } from '../common/roles.decorator'

@Controller('sites')
export class SitesController {
  constructor(private readonly sites: SitesService) {}

  @Get()
  findAll() {
    return this.sites.findAll()
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.sites.findOne(id)
  }

  @Patch(':id')
  @Roles('admin')
  update(@Param('id') id: string, @Body() body: Record<string, unknown>) {
    return this.sites.update(id, body)
  }

  @Delete(':id')
  @Roles('admin')
  remove(@Param('id') id: string) {
    return this.sites.remove(id)
  }
}
