import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ _id: false })
export class TicketMessage {
  @Prop({ required: true })
  senderId: string;

  @Prop({ required: true })
  senderRole: string;

  @Prop({ required: true })
  text: string;

  @Prop({ required: true })
  timestamp: Date;
}

export const TicketMessageSchema =
  SchemaFactory.createForClass(TicketMessage);

@Schema({ timestamps: true })
export class SupportTicket {
  @Prop({ required: true, index: true })
  userId: string;

  @Prop({ type: String, default: null })
  reservationId: string | null;

  @Prop({ required: true })
  subject: string;

  @Prop({
    default: 'open',
    enum: ['open', 'closed'],
  })
  status: string;

  @Prop({
    type: [TicketMessageSchema],
    default: [],
  })
  messages: TicketMessage[];
}

export const SupportTicketSchema =
  SchemaFactory.createForClass(SupportTicket);
