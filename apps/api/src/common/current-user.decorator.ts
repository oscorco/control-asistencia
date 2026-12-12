import { createParamDecorator, ExecutionContext } from '@nestjs/common'
import type { UserRole } from '@visitapp/shared'

export type AuthUser = {
  sub: string
  email: string
  role: UserRole
  siteIds: string[]
}

/** Inyecta el usuario autenticado (payload del JWT) en el handler. */
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): AuthUser => {
  const request = ctx.switchToHttp().getRequest()
  return request.user
})
