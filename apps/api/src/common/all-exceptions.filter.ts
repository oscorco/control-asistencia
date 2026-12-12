import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common'
import { Response } from 'express'

/**
 * Formatea cualquier error en el contrato ApiResponse del frontend:
 * { success: false, error: { code, message, details? } }.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions')

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const res = ctx.getResponse<Response>()

    let status = HttpStatus.INTERNAL_SERVER_ERROR
    let code = 'INTERNAL_ERROR'
    let message = 'Error interno del servidor'
    let details: Record<string, unknown> | undefined

    if (exception instanceof HttpException) {
      status = exception.getStatus()
      code = HttpStatus[status] ?? 'ERROR'
      const body = exception.getResponse()
      if (typeof body === 'string') {
        message = body
      } else if (body && typeof body === 'object') {
        const b = body as Record<string, unknown>
        message = (Array.isArray(b.message) ? b.message.join(', ') : (b.message as string)) || message
        if (b.code) code = String(b.code)
        details = (b.details as Record<string, unknown>) ?? undefined
      }
    } else if (exception instanceof Error) {
      message = exception.message
      this.logger.error(exception.stack)
    }

    res.status(status).json({ success: false, error: { code, message, details } })
  }
}
