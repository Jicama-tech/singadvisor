import {
  IsEmail,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Transform } from 'class-transformer';

/**
 * Public job application (the résumé itself arrives as a multipart `resume`
 * field, validated in the controller's interceptor + service). Mirrors
 * Frontend's `applicationSchema` in `src/lib/validation.ts`.
 */
/** Blank means "not given" (an optional box left empty arrives as ''), and a bare address like linkedin.com/in/jane gets https:// in front. */
const optionalUrl = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const v = value.trim();
  if (!v) return undefined;
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(v) ? v : `https://${v}`;
};

export class SaveApplicationDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @IsEmail()
  @MaxLength(200)
  email!: string;

  @IsString()
  @MinLength(6)
  @MaxLength(30)
  @Matches(/^[+\d][\d\s()-]*$/)
  phone!: string;

  @IsOptional()
  @Transform(optionalUrl)
  @IsUrl({ require_protocol: true }, { message: 'LinkedIn: add the full web address, for example https://linkedin.com/in/yourname' })
  @MaxLength(300)
  linkedin?: string;

  @IsOptional()
  @Transform(optionalUrl)
  @IsUrl({ require_protocol: true }, { message: 'Portfolio: add the full web address, for example https://yourname.com' })
  @MaxLength(300)
  portfolio?: string;

  @IsString()
  @MinLength(50)
  @MaxLength(6000)
  coverLetter!: string;
}
