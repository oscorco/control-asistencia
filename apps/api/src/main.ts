import { NestFactory } from '@nestjs/core'
import { ValidationPipe } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { AppModule } from './app.module'
import { ApiResponseInterceptor } from './common/api-response.interceptor'
import { AllExceptionsFilter } from './common/all-exceptions.filter'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  const config = app.get(ConfigService)

  // WEB_ORIGIN admite varios orígenes separados por coma (p. ej. la IP del
  // Proxmox y localhost), útil cuando el frontend corre en otra máquina.
  const origins = config
    .get<string>('WEB_ORIGIN', 'http://localhost:3000')
    .split(',')
    .map(o => o.trim())
    .filter(Boolean)
  app.enableCors({ origin: origins, credentials: true })
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: false }),
  )
  app.useGlobalInterceptors(new ApiResponseInterceptor())
  app.useGlobalFilters(new AllExceptionsFilter())

  const port = config.get<number>('PORT', 4000)
  await app.listen(port)
  console.log(`VisitApp API escuchando en http://localhost:${port}`)
}

bootstrap()
