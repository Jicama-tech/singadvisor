import { Type } from 'class-transformer';
import {
  ArrayMaxSize, IsArray, IsBoolean, IsEmail, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength, ValidateNested,
} from 'class-validator';

class SlideDto {
  @IsString() @MaxLength(300) src!: string;
  @IsString() @MaxLength(160) caption!: string;
}

export class SaveHomeConfigDto {
  @IsOptional() @IsArray() @ArrayMaxSize(12) @ValidateNested({ each: true }) @Type(() => SlideDto)
  slides?: SlideDto[];

  @IsOptional() @IsArray() @ArrayMaxSize(200) @IsString({ each: true }) @MaxLength(240, { each: true })
  tips?: string[];

  /** Seven arrays (Mon..Sun) of start hours; validated in the service. */
  @IsOptional() @IsArray() @ArrayMaxSize(7)
  weeklyHours?: number[][];

  @IsOptional() @IsArray() @ArrayMaxSize(400) @Matches(/^\d{4}-\d{2}-\d{2}$/, { each: true })
  daysOff?: string[];

  @IsOptional() @IsInt() @Min(1) @Max(180)
  windowDays?: number;

  @IsOptional() @IsBoolean()
  chatEnabled?: boolean;
}

export class CreateConsultationDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/) date!: string;
  @IsInt() @Min(0) @Max(23) hour!: number;
  @IsString() @MinLength(2) @MaxLength(120) name!: string;
  @IsEmail() @MaxLength(200) email!: string;
  @IsOptional() @IsString() @MinLength(6) @MaxLength(30) @Matches(/^[+\d][\d\s()-]*$/) phone?: string;
  @IsOptional() @IsString() @MaxLength(300) topic?: string;
}

export class UpdateConsultationStatusDto {
  @IsIn(['pending', 'confirmed', 'cancelled']) status!: 'pending' | 'confirmed' | 'cancelled';
}
