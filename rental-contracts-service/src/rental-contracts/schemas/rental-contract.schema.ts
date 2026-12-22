import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class RentalContract {
  @Prop({ required: true, unique: true })
  contractNumber: string;

  @Prop({ required: true, unique: true })
  reservationId: string;

  @Prop({ required: true })
  paymentId: string;

  @Prop({ required: true })
  userId: string;

  @Prop({ required: true })
  vehicleId: string;

  @Prop({ required: true })
  vehicleName: string;

  @Prop({ required: true })
  startDate: Date;

  @Prop({ required: true })
  endDate: Date;

  @Prop({ required: true })
  totalPrice: number;

  @Prop({
    default: 'issued',
    enum: ['issued', 'active', 'completed'],
  })
  status: string;
}

export const RentalContractSchema =
  SchemaFactory.createForClass(RentalContract);
