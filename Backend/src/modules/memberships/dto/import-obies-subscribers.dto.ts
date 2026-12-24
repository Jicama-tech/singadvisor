import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsDateString, IsEmail, IsIn, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';

/** One subscription exported from OBIES (see the export file's `subscriptions`). */
export class ObiesSubscriptionRowDto {
  @IsEmail() email!: string;
  @IsOptional() @IsString() @MaxLength(120) name?: string;
  /** the OBIES plan id; matched to the SingAdvisor plan that unlocks it */
  @IsString() @MaxLength(64) obiesPlanId!: string;
  @IsDateString() startsAt!: string;
  @IsDateString() endsAt!: string;
  @IsIn(['live', 'ended', 'cancelled']) state!: 'live' | 'ended' | 'cancelled';
}

export class ImportObiesSubscribersDto {
  @IsArray() @ArrayMaxSize(2000) @ValidateNested({ each: true }) @Type(() => ObiesSubscriptionRowDto)
  rows!: ObiesSubscriptionRowDto[];

  /** true = only report what would happen */
  @IsOptional() @IsBoolean() dryRun?: boolean;
}
