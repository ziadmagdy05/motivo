import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class Reservation {
  @Prop({ required: true, index: true })
  userId: string;

  @Prop({ required: true, index: true })
  vehicleId: string;

  @Prop({ required: true })
  vehicleName: string;

  @Prop({ required: true })
  startDate: Date;

  @Prop({ required: true })
  endDate: Date;

  @Prop({ required: true })
  rentalDays: number;

  @Prop({ required: true })
  dailyRate: number;

  @Prop({ required: true })
  totalPrice: number;

  @Prop({
    default: 'confirmed',
    enum: ['confirmed', 'cancelled'],
  })
  status: string;
}

export const ReservationSchema =
  SchemaFactory.createForClass(Reservation);