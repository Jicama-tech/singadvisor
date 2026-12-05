import { Type } from 'class-transformer';
import {
  ArrayMaxSize, IsArray, IsBoolean, IsIn, IsOptional, IsString, MaxLength, ValidateNested,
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

  @IsOptional() @IsBoolean()
  chatEnabled?: boolean;
}

export class UpdateConsultationStatusDto {
  @IsIn(['pending', 'confirmed', 'cancelled']) status!: 'pending' | 'confirmed' | 'cancelled';
}
