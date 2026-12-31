import { IsEmail, IsOptional, IsString, MaxLength } from 'class-validator';

/**
 * Public — an accepted applicant starts paying for their membership from the Apply page.
 * The identity fields are the ones the Apply page already sends (admissions MineDto); `planId` is only
 * needed when more than one plan is on sale. There is no money field: the amount comes off the plan.
 */
export class StartApplicantMembershipDto {
  @IsOptional() @IsString() credential?: string;
  @IsOptional() @IsString() @MaxLength(2000) handoff?: string;
  @IsOptional() @IsEmail() @MaxLength(200) email?: string;
  @IsOptional() @IsString() @MaxLength(60) planId?: string;
  /** the programme being paid for, when the person has more than one application */
  @IsOptional() @IsString() @MaxLength(64) programmeId?: string;
  @IsOptional() @IsString() @MaxLength(40) couponCode?: string;
}
