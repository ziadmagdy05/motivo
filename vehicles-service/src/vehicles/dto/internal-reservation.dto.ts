import { IsMongoId } from 'class-validator';

export class InternalReservationDto {
  @IsMongoId()
  reservationId: string;
}