import {
  IsIn,
  IsMongoId,
  IsString,
  IsNotEmpty,
  IsNumber,
  Min,
  IsDateString,
} from 'class-validator';

export class PaymentWebhookDto {
  @IsIn(['payment.confirmed'])
  event: string;

  @IsMongoId()
  paymentId: string;

  @IsMongoId()
  reservationId: string;

  @IsMongoId()
  userId: string;

  @IsString()
  @IsNotEmpty()
  vehicleName: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount: number;

  @IsIn(['EGP'])
  currency: string;

  @IsDateString({ strict: true })
  paidAt: string;
}
