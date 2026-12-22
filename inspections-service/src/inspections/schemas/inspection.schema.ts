import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class Inspection {
  @Prop({ required: true })
  contractId: string;

  @Prop({ required: true })
  vehicleId: string;

  @Prop({ required: true })
  vehicleName: string;

  @Prop({
    required: true,
    enum: ['pickup', 'return'],
  })
  type: string;

  @Prop({
    required: true,
    enum: ['excellent', 'good', 'damaged'],
  })
  condition: string;

  @Prop({ required: true })
  mileage: number;

  @Prop({ default: '' })
  notes: string;

  @Prop({ default: 'recorded' })
  status: string;
}

export const InspectionSchema =
  SchemaFactory.createForClass(Inspection);

InspectionSchema.index(
  { contractId: 1, type: 1 },
  { unique: true },
);
