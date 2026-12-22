import {
  IsMongoId,
  IsInt,
  Min,
  Max,
  IsString,
  MinLength,
  MaxLength,
} from 'class-validator';

export class CreateReviewDto {
  @IsMongoId()
  reservationId: string;

  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  @IsString()
  @MinLength(3)
  @MaxLength(1000)
  comment: string;
}
