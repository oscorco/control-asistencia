import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { APP_GUARD } from '@nestjs/core'
import { PrismaModule } from './prisma/prisma.module'
import { AuditModule } from './audit/audit.module'
import { AuthModule } from './auth/auth.module'
import { UsersModule } from './users/users.module'
import { SitesModule } from './sites/sites.module'
import { VisitorsModule } from './visitors/visitors.module'
import { PreRegistrationsModule } from './preregistrations/preregistrations.module'
import { AccessModule } from './access/access.module'
import { StatsModule } from './stats/stats.module'
import { NotificationsModule } from './notifications/notifications.module'
import { MailModule } from './mail/mail.module'
import { HealthController } from './health.controller'
import { JwtAuthGuard } from './auth/jwt-auth.guard'
import { RolesGuard } from './auth/roles.guard'

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuditModule,
    AuthModule,
    UsersModule,
    SitesModule,
    VisitorsModule,
    PreRegistrationsModule,
    AccessModule,
    StatsModule,
    NotificationsModule,
    MailModule,
  ],
  controllers: [HealthController],
  providers: [
    // El orden importa: JwtAuthGuard autentica y luego RolesGuard autoriza.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
