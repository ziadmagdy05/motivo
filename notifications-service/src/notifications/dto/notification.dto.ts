import {
  IsMongoId,
  IsString,
  IsNotEmpty,
  MaxLength,
} from 'class-validator';

export class CreateNotificationDto {
  @IsMongoId()
  userId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  title: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  message: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  source: string;

  @IsMongoId()
  referenceId: string;
}
