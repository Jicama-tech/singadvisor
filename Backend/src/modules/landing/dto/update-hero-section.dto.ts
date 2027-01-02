import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsOptional, IsString, MaxLength, MinLength, ValidateNested } from 'class-validator';

class HeroSlideDto {
  @IsString()
  @MaxLength(300)
  src!: string;

  @IsString()
  @MaxLength(160)
  caption!: string;
}

export class UpdateHeroSectionDto {
  @IsString()
  @MinLength(1)
  eyebrow!: string; // small badge above the title, e.g. "Singapore · Since 2016"

  @IsString()
  @MinLength(1)
  title!: string; // first line, e.g. "Skills that hold up"

  @IsString()
  @MinLength(1)
  titleAccent!: string; // second, differently-styled line, e.g. "under a real week."

  @IsString()
  @MinLength(1)
  description!: string;

  // "{count}" is replaced with the live published-training count at render
  // time — preserves the existing "Browse 8 programmes" behaviour.
  @IsOptional()
  @IsString()
  @MaxLength(500)
  primaryCtaLabel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  primaryCtaHref?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  secondaryCtaLabel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  secondaryCtaHref?: string;

  @IsString()
  @MinLength(1)
  videoSrc!: string;

  @IsString()
  @MinLength(1)
  posterSrc!: string;

  /** Photos for the slideshow on the right of the hero. Optional: none means
   * the site falls back to recent event photos. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => HeroSlideDto)
  slides?: HeroSlideDto[];
}
