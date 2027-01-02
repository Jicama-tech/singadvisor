import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsDateString, IsEmail, IsInt, IsObject, IsOptional, IsString, IsUrl, Matches, Max, MaxLength, Min, MinLength,
} from 'class-validator';

export class ApplyDto {
  @IsOptional() @IsString() credential?: string;
  /** a signed note from OBIES that this person just signed in there */
  @IsOptional() @IsString() @MaxLength(2000) handoff?: string;
  @IsOptional() @IsEmail() @MaxLength(200) email?: string;
  @IsString() @MinLength(2) @MaxLength(120) name!: string;
  @IsString() @MinLength(6) @MaxLength(30) @Matches(/^[+\d][\d\s()-]*$/) phone!: string;
  /** optional extras: dob, grade, school, city, parentName, parentEmail, parentPhone, parentRelation */
  @IsOptional() @IsObject() details?: Record<string, string>;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(10) @IsString({ each: true }) @MaxLength(64, { each: true }) trackIds!: string[];
  @IsString() @MinLength(2) @MaxLength(2000) why!: string;
  /** hours a day the student can give to the course (0.5 to 24) */
  @IsString() @Matches(/^\d{1,2}(\.\d)?$/, { message: 'Please enter the number of hours per day as a number, for example 2 or 1.5.' }) hoursPerDay!: string;
  /** the old availability choice (Full Time, Part Time...); no longer asked */
  @IsOptional() @IsString() @MaxLength(80) availability?: string;
  @IsOptional() @IsString() @MaxLength(500) restrictions?: string;
  @IsOptional() @IsString() @MaxLength(10) prior?: string;
  @IsOptional() @IsString() @MaxLength(1000) priorDetails?: string;
  /** no longer asked; older clients may still send it */
  @IsOptional() @IsBoolean() consentInterview?: boolean;
  @IsBoolean() consentPdpa!: boolean;
  /** optional: the applicant would like a coupon code (a choice, not an agreement) */
  @IsOptional() @IsBoolean() couponOptIn?: boolean;
}

export class MineDto {
  @IsOptional() @IsString() credential?: string;
  @IsOptional() @IsString() @MaxLength(2000) handoff?: string;
  @IsOptional() @IsEmail() @MaxLength(200) email?: string;
  /** which programme's application to answer about (a person can apply for several, one application each) */
  @IsOptional() @IsString() @MaxLength(64) programmeId?: string;
}

export class ScheduleInterviewDto {
  @IsDateString() at!: string;
  @Type(() => Number) @IsInt() @Min(5) @Max(480) durationMin!: number;
  @IsOptional() @IsUrl({ require_tld: false }) @MaxLength(500) link?: string;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
}

/** The courses whose exams are optional for this student (staff choose them from the courses of the tracks applied for). */
export class ExemptionsDto {
  @IsOptional() @IsArray() @ArrayMaxSize(200) @IsString({ each: true }) @MaxLength(80, { each: true }) examExemptCourseIds?: string[];
  /** single tests and assignments that are optional for this student (everything not listed stays mandatory) */
  @IsOptional() @IsArray() @ArrayMaxSize(1000) @IsString({ each: true }) @MaxLength(80, { each: true }) optionalTestIds?: string[];
}

export class DeclineDto {
  @IsOptional() @IsString() @MaxLength(500) reason?: string;
}
