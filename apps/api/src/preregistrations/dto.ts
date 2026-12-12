import { IsIn, IsISO8601, IsOptional, IsString, MinLength } from 'class-validator'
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
  @IsISO8601() expectedAt!: string
  @IsOptional() @IsISO8601() expiresAt?: string
  @IsOptional() @IsString() notes?: string
}
