import { Type } from 'class-transformer';
import {
  ArrayMaxSize, IsArray, IsBoolean, IsIn, IsOptional, IsString, MaxLength, ValidateNested,
} from 'class-validator';

class SlideDto {
  @IsString() @MaxLength(300) src!: string;
  @IsString() @MaxLength(160) caption!: string;
}

/** The rows of the homepage's "Everything in one place" section that can be edited (see HomepageService.cleanOfferings). */
export const OFFERING_KEYS = ['trainings', 'events', 'consultancy', 'life', 'careers', 'insights'] as const;

class OfferingDto {
  @IsIn(OFFERING_KEYS as unknown as string[]) key!: string;
  @IsOptional() @IsBoolean() show?: boolean;
  @IsOptional() @IsString() @MaxLength(60) eyebrow?: string;
  @IsOptional() @IsString() @MaxLength(120) title?: string;
  @IsOptional() @IsString() @MaxLength(600) body?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(6) @IsString({ each: true }) @MaxLength(160, { each: true }) points?: string[];
  @IsOptional() @IsString() @MaxLength(60) cta?: string;
  @IsOptional() @IsString() @MaxLength(300) href?: string;
  @IsOptional() @IsString() @MaxLength(300) image?: string;
  @IsOptional() @IsString() @MaxLength(160) alt?: string;
}

export class SaveHomeConfigDto {
  @IsOptional() @IsArray() @ArrayMaxSize(12) @ValidateNested({ each: true }) @Type(() => OfferingDto)
  offerings?: OfferingDto[];

  @IsOptional() @IsArray() @ArrayMaxSize(12) @ValidateNested({ each: true }) @Type(() => SlideDto)
  slides?: SlideDto[];

  @IsOptional() @IsArray() @ArrayMaxSize(200) @IsString({ each: true }) @MaxLength(240, { each: true })
  tips?: string[];

  @IsOptional() @IsBoolean()
  chatEnabled?: boolean;
}

export class UpdateConsultationStatusDto {
  @IsIn(['pending', 'confirmed', 'cancelled']) status!: 'pending' | 'confirmed' | 'cancelled';
}
