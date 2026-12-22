import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class Payment {
  @Prop({ required: true, unique: true })
  reservationId: string;

  @Prop({ required: true })
  userId: string;

  @Prop({ required: true })
  vehicleName: string;

  @Prop({ required: true })
  amount: number;

  @Prop({ default: 'EGP' })
  currency: string;

  @Prop({ default: 'simulation' })
  method: string;

  @Prop({
    default: 'pending',
    enum: ['pending', 'paid'],
  })
  status: string;

  @Prop({ type: Date, default: null })
  paidAt: Date | null;
}

export const PaymentSchema =
  SchemaFactory.createForClass(Payment);
