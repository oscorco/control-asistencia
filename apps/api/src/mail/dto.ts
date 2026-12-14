import { IsBoolean, IsEmail, IsInt, IsOptional, IsString, Max, Min } from 'class-validator'

export class SaveMailConfigDto {
  @IsOptional() @IsString()
  host?: string

  @IsOptional() @IsInt() @Min(1) @Max(65535)
  port?: number

  @IsOptional() @IsBoolean()
  secure?: boolean

  @IsOptional() @IsString()
  username?: string

  @IsOptional() @IsString()
  password?: string

  @IsOptional() @IsString()
  from?: string

  @IsOptional() @IsBoolean()
  enabled?: boolean
}

export class TestMailDto {
  @IsEmail({}, { message: 'Correo de destino no válido' })
  to!: string
}
