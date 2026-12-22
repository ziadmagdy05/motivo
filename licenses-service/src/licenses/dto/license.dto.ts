import {
  IsMongoId,
  IsString,
  MinLength,
  MaxLength,
  IsDateString,
  Matches,
  IsIn,
} from 'class-validator';

export class CreateLicenseDto {
  @IsMongoId()
  customerId: string;

  @IsString()
  @MinLength(3)
  @MaxLength(50)
  reference: string;

  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  expiryDate: string;
}

export class ReviewLicenseDto {
  @IsIn(['approved', 'rejected'])
  status: string;
}
