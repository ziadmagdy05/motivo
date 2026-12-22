import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class Invoice {
  @Prop({ required: true, unique: true })
  invoiceNumber: string;

  @Prop({ required: true, unique: true })
  paymentId: string;

  @Prop({ required: true })
  reservationId: string;

  @Prop({ required: true })
  userId: string;

  @Prop({ required: true })
  vehicleName: string;

  @Prop({ required: true })
  amount: number;

  @Prop({ default: 'EGP' })
  currency: string;

  @Prop({ required: true })
  paidAt: Date;

  @Prop({ default: 'issued' })
  status: string;
}

export const InvoiceSchema =
  SchemaFactory.createForClass(Invoice);
