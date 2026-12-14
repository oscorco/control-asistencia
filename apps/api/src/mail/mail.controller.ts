import { Body, Controller, Get, Post, Put } from '@nestjs/common'
import { Roles } from '../common/roles.decorator'
import { MailConfigService } from './mail-config.service'
import { MailService } from './mail.service'
import { SaveMailConfigDto, TestMailDto } from './dto'

@Controller('mail')
export class MailController {
  constructor(
    private readonly mailConfig: MailConfigService,
    private readonly mail: MailService,
  ) {}

  @Get('config')
  @Roles('admin')
  getConfig() {
    return this.mailConfig.getPublic()
  }

  @Put('config')
  @Roles('admin')
  saveConfig(@Body() dto: SaveMailConfigDto) {
    return this.mailConfig.save(dto)
  }

  @Post('test')
  @Roles('admin')
  async test(@Body() dto: TestMailDto) {
    try {
      const res = await this.mail.sendTest(dto.to)
      return { ...res, to: dto.to }
    } catch (e) {
      // No lanzamos: el panel muestra el error SMTP tal cual (auth, conexión, etc.).
      return { delivered: false, source: 'none' as const, to: dto.to, error: e instanceof Error ? e.message : String(e) }
    }
  }
}
