import { IsIn, IsOptional, IsString } from 'class-validator'
import type { DocumentType } from '@visitapp/shared'

const DOC_TYPES = ['CC', 'CE', 'PA', 'NIT', 'TI']

export class CheckInDto {
  @IsOptional() @IsString() preRegistrationId?: string
  @IsOptional() @IsString() qrCode?: string
  @IsOptional() @IsString() firstName?: string
  @IsOptional() @IsString() lastName?: string
  @IsOptional() @IsString() email?: string
  @IsOptional() @IsString() phone?: string
  @IsOptional() @IsIn(DOC_TYPES) documentType?: DocumentType
  @IsOptional() @IsString() documentNumber?: string
  @IsOptional() @IsString() company?: string
  @IsOptional() @IsString() position?: string
  @IsOptional() @IsString() purpose?: string
  @IsOptional() @IsString() hostId?: string
}

export class UpdateVisitorDto {
  @IsOptional() @IsString() firstName?: string
  @IsOptional() @IsString() lastName?: string
  @IsOptional() @IsString() email?: string
  @IsOptional() @IsString() phone?: string
  @IsOptional() @IsIn(DOC_TYPES) documentType?: DocumentType
  @IsOptional() @IsString() documentNumber?: string
  @IsOptional() @IsString() company?: string
  @IsOptional() @IsString() position?: string
  @IsOptional() @IsString() purpose?: string
  @IsOptional() @IsString() hostId?: string
  @IsOptional() @IsString() notes?: string
}
