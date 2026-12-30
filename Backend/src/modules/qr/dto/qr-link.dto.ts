import { IsBoolean, IsOptional, IsString, IsUrl, MaxLength } from 'class-validator';

/** http(s) only: a QR that opens `javascript:` or a file path is never wanted. */
const URL_OPTIONS = { protocols: ['http', 'https'], require_protocol: true, require_tld: false };

export class CreateQrLinkDto {
  @IsOptional() @IsString() @MaxLength(120) label?: string;
  @IsString() @IsUrl(URL_OPTIONS, { message: 'Enter a full link that starts with http:// or https://' }) @MaxLength(2000) url!: string;
}

export class UpdateQrLinkDto {
  @IsOptional() @IsString() @MaxLength(120) label?: string;
  @IsOptional() @IsString() @IsUrl(URL_OPTIONS, { message: 'Enter a full link that starts with http:// or https://' }) @MaxLength(2000) url?: string;
  @IsOptional() @IsBoolean() active?: boolean;
}
