import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class Notification {
  @Prop({ required: true, index: true })
  userId: string;

  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  message: string;

  @Prop({ required: true })
  source: string;

  @Prop({ required: true })
  referenceId: string;

  @Prop({ default: false })
  read: boolean;
}

export const NotificationSchema =
  SchemaFactory.createForClass(Notification);
