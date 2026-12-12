import { IsIn, IsObject, IsOptional, IsString, MinLength } from 'class-validator'

const DEVICE_TYPES = ['gate', 'door', 'turnstile', 'kiosk']
const DEVICE_STATUSES = ['online', 'offline', 'error']

export class CreateDeviceDto {
  @IsString() @MinLength(2) name!: string
  @IsIn(DEVICE_TYPES) type!: string
  @IsString() @MinLength(2) location!: string
  @IsOptional() @IsString() ipAddress?: string
  @IsOptional() @IsIn(DEVICE_STATUSES) status?: string
  @IsOptional() @IsObject() config?: Record<string, unknown>
}

export class UpdateDeviceDto {
  @IsOptional() @IsString() @MinLength(2) name?: string
  @IsOptional() @IsIn(DEVICE_TYPES) type?: string
  @IsOptional() @IsString() @MinLength(2) location?: string
  @IsOptional() @IsString() ipAddress?: string
  @IsOptional() @IsIn(DEVICE_STATUSES) status?: string
  @IsOptional() @IsObject() config?: Record<string, unknown>
}
