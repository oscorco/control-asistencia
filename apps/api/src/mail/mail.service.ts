import { Injectable, Logger } from '@nestjs/common'
import * as nodemailer from 'nodemailer'
import * as QRCode from 'qrcode'
import { MailConfigService } from './mail-config.service'
import { hostArrivalEmail, visitorQrEmail, type HostArrivalData, type VisitorQrData } from './templates'

type Attachment = { filename: string; content: Buffer; cid?: string }
type SendOpts = { to: string; subject: string; html: string; text?: string; attachments?: Attachment[] }

/**
 * Envío de correo. La configuración SMTP sale de MailConfigService (panel en BD,
 * o variables de entorno como respaldo). Si no hay ninguna, los correos se
 * registran pero NO se entregan, de modo que el check-in nunca falla por correo.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger('MailService')

  constructor(private readonly mailConfig: MailConfigService) {}

  /** Envía un correo con la config efectiva actual. Nunca lanza: devuelve true/false. */
  async send(opts: SendOpts): Promise<boolean> {
    const eff = await this.mailConfig.effective()
    try {
      if (!eff) {
        // Sin SMTP: no se entrega, solo se registra.
        const probe = nodemailer.createTransport({ jsonTransport: true })
        await probe.sendMail({ from: 'VisitApp <no-reply@visitapp.local>', ...opts })
        this.logger.log(`[correo simulado] para ${opts.to}: "${opts.subject}" (configure SMTP para entrega real)`)
        return true
      }
      const transporter = nodemailer.createTransport({
        host: eff.host,
        port: eff.port,
        secure: eff.secure,
        auth: eff.user ? { user: eff.user, pass: eff.pass } : undefined,
      })
      await transporter.sendMail({ from: eff.from, ...opts })
      this.logger.log(`Correo enviado a ${opts.to} ("${opts.subject}") vía ${eff.host} [${eff.source}]`)
      return true
    } catch (e) {
      this.logger.error(`Fallo al enviar correo a ${opts.to}: ${e instanceof Error ? e.message : String(e)}`)
      return false
    }
  }

  /** Igual que send() pero propaga el error (para el "correo de prueba" del panel). */
  async sendOrThrow(opts: SendOpts): Promise<{ delivered: boolean; source: 'db' | 'env' | 'none' }> {
    const eff = await this.mailConfig.effective()
    if (!eff) {
      this.logger.log(`[correo simulado] para ${opts.to}: "${opts.subject}" (sin SMTP configurado)`)
      return { delivered: false, source: 'none' }
    }
    const transporter = nodemailer.createTransport({
      host: eff.host,
      port: eff.port,
      secure: eff.secure,
      auth: eff.user ? { user: eff.user, pass: eff.pass } : undefined,
    })
    await transporter.sendMail({ from: eff.from, ...opts })
    this.logger.log(`Correo de prueba enviado a ${opts.to} vía ${eff.host} [${eff.source}]`)
    return { delivered: true, source: eff.source }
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

  /** Correo de prueba desde el panel de configuración. */
  async sendTest(to: string): Promise<{ delivered: boolean; source: 'db' | 'env' | 'none' }> {
    const html = hostArrivalEmail({
      hostName: 'Administrador',
      visitorName: 'Correo de prueba',
      company: 'VisitApp',
      purpose: 'Verificación de configuración SMTP',
      siteName: 'VisitApp',
      badgeNumber: null,
      checkInTime: new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Bogota' }).format(new Date()),
    }).html
    return this.sendOrThrow({
      to,
      subject: 'Correo de prueba — VisitApp',
      html,
      text: 'Este es un correo de prueba de VisitApp. Si lo recibió, la configuración SMTP funciona.',
    })
  }
}
