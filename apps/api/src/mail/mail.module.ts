import { Global, Module } from '@nestjs/common'
import { MailService } from './mail.service'
import { MailConfigService } from './mail-config.service'
import { MailController } from './mail.controller'

@Global()
@Module({
  providers: [MailService, MailConfigService],
  controllers: [MailController],
  exports: [MailService],
})
export class MailModule {}
