import { Module } from '@nestjs/common'
import { PreRegistrationsService } from './preregistrations.service'
import { PreRegistrationsController } from './preregistrations.controller'

@Module({
  providers: [PreRegistrationsService],
  controllers: [PreRegistrationsController],
  exports: [PreRegistrationsService],
})
export class PreRegistrationsModule {}
