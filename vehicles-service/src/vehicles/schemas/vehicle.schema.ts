import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class Vehicle {
  @Prop({ required: true })
  brand: string;

  @Prop({ required: true })
  model: string;

  @Prop({ required: true })
  year: number;

  @Prop({ required: true })
  category: string;

  @Prop({ required: true })
  dailyRate: number;

  @Prop({ required: true })
  transmission: string;

  @Prop({ required: true })
  seats: number;

  @Prop({ default: '' })
  imageUrl: string;

  @Prop({
    default: 'available',
    enum: ['available', 'reserved', 'maintenance'],
  })
  status: string;

  @Prop({
    type: String,
    default: null,
    select: false,
  })
  reservationId: string | null;
}

export const VehicleSchema =
  SchemaFactory.createForClass(Vehicle);