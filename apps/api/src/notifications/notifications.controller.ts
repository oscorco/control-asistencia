import { Controller, Get, Param, Post } from '@nestjs/common'
import { NotificationsService } from './notifications.service'
import { CurrentUser, AuthUser } from '../common/current-user.decorator'

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.notifications.listForUser(user.sub)
  }

  @Post(':id/read')
  markRead(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.notifications.markRead(id, user.sub)
  }
}
