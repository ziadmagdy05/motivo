import {
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class RefreshAnalyticsDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  label?: string;
}
