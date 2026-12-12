import { IsIn, IsOptional, IsString, MinLength } from 'class-validator'
import type { DocumentType } from '@visitapp/shared'

const DOC_TYPES = ['CC', 'CE', 'PA', 'NIT', 'TI']

export class CreatePreRegistrationDto {
  @IsString() @MinLength(2) visitorFirstName!: string
  @IsString() @MinLength(2) visitorLastName!: string
  @IsOptional() @IsString() visitorEmail?: string
  @IsOptional() @IsString() visitorPhone?: string
  @IsIn(DOC_TYPES) visitorDocumentType!: DocumentType
  @IsString() visitorDocumentNumber!: string
  @IsOptional() @IsString() visitorCompany?: string
  @IsOptional() @IsString() visitorPosition?: string
  @IsString() @MinLength(5) purpose!: string
  @IsString() hostId!: string
  // Llega como datetime-local ("yyyy-MM-ddTHH:mm"); el servicio lo normaliza con new Date().
  @IsString() expectedAt!: string
  @IsOptional() @IsString() expiresAt?: string
  @IsOptional() @IsString() notes?: string
}

export class UpdatePreRegistrationDto {
  @IsOptional() @IsString() @MinLength(2) visitorFirstName?: string
  @IsOptional() @IsString() @MinLength(2) visitorLastName?: string
  @IsOptional() @IsString() visitorEmail?: string
  @IsOptional() @IsString() visitorPhone?: string
  @IsOptional() @IsIn(DOC_TYPES) visitorDocumentType?: DocumentType
  @IsOptional() @IsString() visitorDocumentNumber?: string
  @IsOptional() @IsString() visitorCompany?: string
  @IsOptional() @IsString() visitorPosition?: string
  @IsOptional() @IsString() @MinLength(5) purpose?: string
  @IsOptional() @IsString() hostId?: string
  @IsOptional() @IsString() expectedAt?: string
  @IsOptional() @IsString() expiresAt?: string
  @IsOptional() @IsString() notes?: string
}
