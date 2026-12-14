import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../prisma/prisma.service'
import { encryptSecret, decryptSecret } from '../common/crypto.util'

const ROW_ID = 'default'
const DEFAULT_FROM = 'VisitApp <no-reply@visitapp.local>'

export type EffectiveMail = {
  host: string
  port: number
  secure: boolean
  user?: string
  pass?: string
  from: string
  source: 'db' | 'env'
}

export type MailConfigInput = {
  host?: string
  port?: number
  secure?: boolean
  username?: string
  password?: string
  from?: string
  enabled?: boolean
}

export type MailConfigPublic = {
  host: string
  port: number
  secure: boolean
  username: string
  from: string
  enabled: boolean
  hasPassword: boolean
  /** De dónde saldría realmente el correo ahora mismo. */
  source: 'db' | 'env' | 'none'
}

@Injectable()
export class MailConfigService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private secret(): string {
    return (
      this.config.get<string>('MAIL_SECRET') ||
      this.config.get<string>('JWT_ACCESS_SECRET') ||
      'visitapp-mail-secret'
    )
  }

  private getRow() {
    return this.prisma.mailConfig.findUnique({ where: { id: ROW_ID } })
  }

  /** Config SMTP del entorno, si existe (respaldo cuando no hay config en BD). */
  private envConfig(): EffectiveMail | null {
    const host = this.config.get<string>('SMTP_HOST')?.trim()
    if (!host) return null
    const user = this.config.get<string>('SMTP_USER')?.trim()
    return {
      host,
      port: Number(this.config.get<string>('SMTP_PORT') ?? 587),
      secure: (this.config.get<string>('SMTP_SECURE') ?? 'false').toLowerCase() === 'true',
      user: user || undefined,
      pass: this.config.get<string>('SMTP_PASS') || undefined,
      from: this.config.get<string>('MAIL_FROM')?.trim() || DEFAULT_FROM,
      source: 'env',
    }
  }

  /** Config efectiva: BD (si está activa y con host) tiene prioridad sobre el entorno. */
  async effective(): Promise<EffectiveMail | null> {
    const row = await this.getRow()
    if (row?.enabled && row.host) {
      return {
        host: row.host,
        port: row.port,
        secure: row.secure,
        user: row.username || undefined,
        pass: decryptSecret(row.password, this.secret()) || undefined,
        from: row.from?.trim() || DEFAULT_FROM,
        source: 'db',
      }
    }
    return this.envConfig()
  }

  /** Datos para el panel (sin la contraseña). */
  async getPublic(): Promise<MailConfigPublic> {
    const row = await this.getRow()
    const eff = await this.effective()
    return {
      host: row?.host ?? '',
      port: row?.port ?? 587,
      secure: row?.secure ?? false,
      username: row?.username ?? '',
      from: row?.from ?? '',
      enabled: row?.enabled ?? false,
      hasPassword: !!row?.password,
      source: eff?.source ?? 'none',
    }
  }

  /** Guarda la config. La contraseña solo se actualiza si viene un valor no vacío. */
  async save(input: MailConfigInput): Promise<MailConfigPublic> {
    const data: Record<string, unknown> = {
      host: input.host?.trim() || null,
      port: input.port ?? 587,
      secure: !!input.secure,
      username: input.username?.trim() || null,
      from: input.from?.trim() || null,
      enabled: !!input.enabled,
    }
    if (input.password && input.password.length > 0) {
      data.password = encryptSecret(input.password, this.secret())
    }
    await this.prisma.mailConfig.upsert({
      where: { id: ROW_ID },
      create: { id: ROW_ID, ...(data as object) },
      update: data as object,
    })
    return this.getPublic()
  }
}
