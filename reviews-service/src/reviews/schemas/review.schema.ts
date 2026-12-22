import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class Review {
  @Prop({ required: true, unique: true })
  reservationId: string;

  @Prop({ required: true })
  userId: string;

  @Prop({ required: true, index: true })
  vehicleId: string;

  @Prop({ required: true })
  vehicleName: string;

  @Prop({ required: true, min: 1, max: 5 })
  rating: number;

  @Prop({ required: true })
  comment: string;
}

export const ReviewSchema =
  SchemaFactory.createForClass(Review);
