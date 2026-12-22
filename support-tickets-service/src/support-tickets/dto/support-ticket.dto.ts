import {
  IsMongoId,
  IsOptional,
  IsString,
  MinLength,
  MaxLength,
} from 'class-validator';

export class CreateTicketDto {
  @IsOptional()
  @IsMongoId()
  reservationId?: string;

  @IsString()
  @MinLength(3)
  @MaxLength(100)
  subject: string;

  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  message: string;
}

export class SendMessageDto {
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  text: string;
}
