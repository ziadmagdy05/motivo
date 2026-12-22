import {
  Injectable,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Invoice } from './schemas/invoice.schema';
import { PaymentWebhookDto } from './dto/payment-webhook.dto';

@Injectable()
export class InvoicesService {
  private readonly logger = new Logger('InvoicesService');

  constructor(
    @InjectModel(Invoice.name)
    private invoiceModel: Model<Invoice>,
  ) {}

  async handleWebhook(dto: PaymentWebhookDto) {
    this.logger.log(
      `Received payment.confirmed webhook for ${dto.paymentId}`,
    );

    try {
      return await this.invoiceModel.findOneAndUpdate(
        {
          paymentId: dto.paymentId,
        },
        {
          $setOnInsert: {
            invoiceNumber: `INV-${dto.paymentId.toUpperCase()}`,
            paymentId: dto.paymentId,
            reservationId: dto.reservationId,
            userId: dto.userId,
            vehicleName: dto.vehicleName,
            amount: dto.amount,
            currency: dto.currency,
            paidAt: new Date(dto.paidAt),
            status: 'issued',
          },
        },
        {
          upsert: true,
          returnDocument: 'after',
          runValidators: true,
        },
      );
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 11000
      ) {
        const existing = await this.invoiceModel.findOne({
          paymentId: dto.paymentId,
        });

        if (existing) {
          return existing;
        }
      }

      throw error;
    }
  }

  async findAll() {
    return this.invoiceModel
      .find()
      .sort({ createdAt: -1 })
      .exec();
  }

  async findOne(id: string) {
    const invoice = await this.invoiceModel.findById(id);

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    return invoice;
  }
}
