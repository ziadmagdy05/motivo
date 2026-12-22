import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class AnalyticsSnapshot {
  @Prop({ default: 'Dashboard refresh' })
  label: string;

  @Prop({ required: true })
  totalVehicles: number;

  @Prop({ required: true })
  availableVehicles: number;

  @Prop({ required: true })
  reservedVehicles: number;

  @Prop({ required: true })
  maintenanceVehicles: number;

  @Prop({ required: true })
  totalReservations: number;

  @Prop({ required: true })
  confirmedReservations: number;

  @Prop({ required: true })
  cancelledReservations: number;

  @Prop({ required: true })
  paidPayments: number;

  @Prop({ required: true })
  totalRevenue: number;

  @Prop({ required: true })
  totalReviews: number;

  @Prop({ required: true })
  averageRating: number;

  @Prop({ required: true })
  generatedAt: Date;
}

export const AnalyticsSnapshotSchema =
  SchemaFactory.createForClass(AnalyticsSnapshot);
