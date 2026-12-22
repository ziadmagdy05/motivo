import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class Maintenance {
  @Prop({ required: true })
  vehicleId: string;

  @Prop({ required: true })
  vehicleName: string;

  @Prop({ required: true })
  branchId: string;

  @Prop({ required: true })
  branchName: string;

  @Prop({ required: true })
  issue: string;

  @Prop({
    default: 'open',
    enum: ['open', 'completed'],
  })
  status: string;

  @Prop({ type: Date, default: null })
  completedAt: Date | null;
}

export const MaintenanceSchema =
  SchemaFactory.createForClass(Maintenance);

MaintenanceSchema.index(
  { vehicleId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'open' },
  },
);
