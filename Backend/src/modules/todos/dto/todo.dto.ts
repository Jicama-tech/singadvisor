import { IsBoolean, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CreateTodoDto {
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  title!: string;

  /** In-site paths only — a stored link is rendered as an anchor, so an
   * absolute or `javascript:` URL is refused outright. */
  @IsOptional()
  @IsString()
  @MaxLength(300)
  @Matches(/^\/(?!\/)[^\s]*$/, { message: 'href must be a path on this site' })
  href?: string;
}

export class UpdateTodoDto {
  @IsOptional()
  @IsBoolean()
  done?: boolean;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  title?: string;
}
