import {
  IsMongoId,
  IsDateString,
  Matches,
} from 'class-validator';

export class CreateReservationDto {
  @IsMongoId()
  vehicleId: string;

  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  startDate: string;

  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  endDate: string;
}