import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import * as nodemailer from 'nodemailer'
import type { Transporter } from 'nodemailer'
import * as QRCode from 'qrcode'
import { hostArrivalEmail, visitorQrEmail, type HostArrivalData, type VisitorQrData } from './templates'

type Attachment = { filename: string; content: Buffer; cid?: string }
type SendOpts = { to: string; subject: string; html: string; text?: string; attachments?: Attachment[] }

/**
 * Envío de correo. Usa SMTP si está configurado (SMTP_HOST); si no, cae en un
 * transporte que NO entrega y solo registra, para que el check-in nunca falle
 * por falta de correo. Para entrega real, defina SMTP_* y reinicie la API.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger('MailService')
  private readonly transporter: Transporter
  private readonly from: string
  readonly configured: boolean

  constructor(config: ConfigService) {
    const host = config.get<string>('SMTP_HOST')?.trim()
    this.from = config.get<string>('MAIL_FROM')?.trim() || 'VisitApp <no-reply@visitapp.local>'
    if (host) {
      const user = config.get<string>('SMTP_USER')?.trim()
      this.transporter = nodemailer.createTransport({
        host,
        port: Number(config.get<string>('SMTP_PORT') ?? 587),
        secure: (config.get<string>('SMTP_SECURE') ?? 'false').toLowerCase() === 'true',
        auth: user ? { user, pass: config.get<string>('SMTP_PASS') } : undefined,
      })
      this.configured = true
      this.logger.log(`SMTP configurado (${host}). Los correos se entregarán.`)
    } else {
      this.transporter = nodemailer.createTransport({ jsonTransport: true })
      this.configured = false
      this.logger.warn(
        'SMTP no configurado (SMTP_HOST vacío): los correos se registran pero NO se entregan. Defina SMTP_HOST/PORT/USER/PASS para envío real.',
      )
    }
  }

  /** Envía un correo. Nunca lanza: devuelve true/false. */
  async send(opts: SendOpts): Promise<boolean> {
    try {
      await this.transporter.sendMail({ from: this.from, ...opts })
      if (this.configured) this.logger.log(`Correo enviado a ${opts.to}: "${opts.subject}"`)
      else this.logger.log(`[correo simulado] para ${opts.to}: "${opts.subject}" (configure SMTP_* para entrega real)`)
      return true
    } catch (e) {
      this.logger.error(`Fallo al enviar correo a ${opts.to}: ${e instanceof Error ? e.message : String(e)}`)
      return false
    }
  }

  /** Genera el PNG del QR. Devuelve null si falla (el correo se envía sin imagen). */
  private async qrPng(value: string): Promise<Buffer | null> {
    try {
      return await QRCode.toBuffer(value, { width: 440, margin: 1, errorCorrectionLevel: 'M' })
    } catch (e) {
      this.logger.error(`No se pudo generar el QR: ${e instanceof Error ? e.message : String(e)}`)
      return null
    }
  }

  /** Aviso de llegada al anfitrión. */
  async sendHostArrival(to: string, data: HostArrivalData): Promise<boolean> {
    if (!to) return false
    const { subject, html, text } = hostArrivalEmail(data)
    return this.send({ to, subject, html, text })
  }

  /** Correo al visitante con su QR para la salida. */
  async sendVisitorQr(to: string, data: Omit<VisitorQrData, 'qrCid'>): Promise<boolean> {
    if (!to) return false
    const cid = 'qr-salida'
    const png = await this.qrPng(data.qrCode)
    const { subject, html, text } = visitorQrEmail({ ...data, qrCid: cid })
    return this.send({
      to,
      subject,
      html,
      text,
      attachments: png ? [{ filename: 'qr-salida.png', content: png, cid }] : undefined,
    })
  }
}
