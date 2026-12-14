import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common'
import { SitesService } from './sites.service'
import { Roles } from '../common/roles.decorator'

@Controller('sites')
export class SitesController {
  constructor(private readonly sites: SitesService) {}

  @Get()
  findAll() {
    return this.sites.findAll()
  }

  @Post()
  @Roles('admin')
  create(@Body() body: Record<string, unknown>) {
    return this.sites.create(body)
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
