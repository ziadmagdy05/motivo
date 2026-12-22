import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class License {
  @Prop({ required: true, unique: true })
  customerId: string;

  @Prop({ required: true })
  customerName: string;

  @Prop({ required: true })
  reference: string;

  @Prop({ required: true })
  expiryDate: Date;

  @Prop({
    default: 'pending',
    enum: ['pending', 'approved', 'rejected'],
  })
  status: string;

  @Prop({ default: 0 })
  revision: number;

  @Prop({ type: Date, default: null })
  reviewedAt: Date | null;
}

export const LicenseSchema =
  SchemaFactory.createForClass(License);
