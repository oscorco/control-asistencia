import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common'
import { Observable } from 'rxjs'
import { map } from 'rxjs/operators'

/**
 * Envuelve toda respuesta exitosa en el contrato ApiResponse<T> que espera el
 * frontend: { success: true, data }. Los errores los formatea AllExceptionsFilter.
 */
@Injectable()
export class ApiResponseInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(map(data => ({ success: true, data })))
  }
}
