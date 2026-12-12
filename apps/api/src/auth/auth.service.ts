import { Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import * as argon2 from 'argon2'
import type { AuthSession, AuthTokens } from '@visitapp/shared'
import { UsersService } from '../users/users.service'

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login(email: string, password: string): Promise<AuthSession> {
    const user = await this.users.findByEmailWithSecret(email)
    if (!user || !(await argon2.verify(user.passwordHash, password))) {
      throw new UnauthorizedException({ code: 'INVALID_CREDENTIALS', message: 'Credenciales inválidas' })
    }
    const siteIds = user.sites.map(s => s.id)
    const tokens = await this.issueTokens(user.id, user.email, user.role, siteIds)
    return { user: UsersService.toUser(user), tokens }
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    let payload: { sub: string }
    try {
      payload = await this.jwt.verifyAsync(refreshToken, {
        secret: this.config.get<string>('JWT_REFRESH_SECRET'),
      })
    } catch {
      throw new UnauthorizedException({ code: 'INVALID_TOKEN', message: 'Refresh token inválido' })
    }
    const user = await this.users.findByIdWithSites(payload.sub)
    if (!user) throw new UnauthorizedException({ code: 'INVALID_TOKEN', message: 'Usuario no existe' })
    return this.issueTokens(user.id, user.email, user.role, user.sites.map(s => s.id))
  }

  async me(userId: string) {
    return this.users.findOne(userId)
  }

  private async issueTokens(
    sub: string,
    email: string,
    role: string,
    siteIds: string[],
  ): Promise<AuthTokens> {
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(
        { sub, email, role, siteIds },
        {
          secret: this.config.get<string>('JWT_ACCESS_SECRET'),
          expiresIn: this.config.get<string>('JWT_ACCESS_TTL', '15m'),
        },
      ),
      this.jwt.signAsync(
        { sub },
        {
          secret: this.config.get<string>('JWT_REFRESH_SECRET'),
          expiresIn: this.config.get<string>('JWT_REFRESH_TTL', '7d'),
        },
      ),
    ])
    return { accessToken, refreshToken }
  }
}
