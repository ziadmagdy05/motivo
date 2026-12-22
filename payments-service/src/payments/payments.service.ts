import {
  Injectable,
  NotFoundException,
  ConflictException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { Model } from 'mongoose';
import { createHmac } from 'node:crypto';
import { Payment } from './schemas/payment.schema';
import { CreatePaymentDto } from './dto/payment.dto';

interface ReservationResponse {
  userId: string;
  vehicleName: string;
  totalPrice: number;
  status: string;
}

@Injectable()
export class PaymentsService {
  constructor(
    @InjectModel(Payment.name)
    private paymentModel: Model<Payment>,
    private config: ConfigService,
  ) {}

  private async getReservation(id: string, token: string) {
    const baseUrl =
      this.config.getOrThrow<string>('RESERVATIONS_SERVICE_URL');

    let response: Response;

    try {
      response = await fetch(
        `${baseUrl}/reservations/${id}`,
        {
          headers: { Authorization: token },
          signal: AbortSignal.timeout(10000),
        },
      );
    } catch {
      throw new ServiceUnavailableException(
        'Reservations Service unavailable',
      );
    }

    if (response.status === 404) {
      throw new NotFoundException('Reservation not found');
    }

    if (!response.ok) {
      throw new ServiceUnavailableException(
        'Reservation request failed',
      );
    }

    return (await response.json()) as ReservationResponse;
  }

  async create(dto: CreatePaymentDto, token: string) {
    const reservation = await this.getReservation(
      dto.reservationId,
      token,
    );

    if (reservation.status !== 'confirmed') {
      throw new ConflictException(
        'Reservation must be confirmed',
      );
    }

    if (
      !Number.isFinite(reservation.totalPrice) ||
      reservation.totalPrice <= 0
    ) {
      throw new ConflictException('Invalid reservation price');
    }

    try {
      return await this.paymentModel.create({
        reservationId: dto.reservationId,
        userId: reservation.userId,
        vehicleName: reservation.vehicleName,
        amount: reservation.totalPrice,
        currency: 'EGP',
        method: 'simulation',
        status: 'pending',
      });
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException(
          'Payment already exists for this reservation',
        );
      }

      throw error;
    }
  }

  async findAll() {
    return this.paymentModel
      .find()
      .sort({ createdAt: -1 })
      .exec();
  }

  async findOne(id: string) {
    const payment = await this.paymentModel.findById(id);

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    return payment;
  }

  async confirm(id: string, token: string) {
    let payment = await this.findOne(id);

    if (payment.status === 'pending') {
      const reservation = await this.getReservation(
        payment.reservationId,
        token,
      );

      if (reservation.status !== 'confirmed') {
        throw new ConflictException(
          'Reservation is no longer confirmed',
        );
      }

      const updated = await this.paymentModel.findOneAndUpdate(
        { _id: id, status: 'pending' },
        {
          $set: {
            status: 'paid',
            paidAt: new Date(),
          },
        },
        { returnDocument: 'after' },
      );

      payment = updated || await this.findOne(id);
    }

    if (!payment.paidAt) {
      throw new ConflictException('Payment is not confirmed');
    }

    const payload = {
      event: 'payment.confirmed',
      paymentId: payment._id.toString(),
      reservationId: payment.reservationId,
      userId: payment.userId,
      vehicleName: payment.vehicleName,
      amount: payment.amount,
      currency: payment.currency,
      paidAt: payment.paidAt.toISOString(),
    };

    const canonical = JSON.stringify([
      payload.event,
      payload.paymentId,
      payload.reservationId,
      payload.userId,
      payload.vehicleName,
      payload.amount,
      payload.currency,
      payload.paidAt,
    ]);

    const secret =
      this.config.getOrThrow<string>('WEBHOOK_SECRET');

    const signature = createHmac('sha256', secret)
      .update(canonical)
      .digest('hex');

    const invoicesUrl =
      this.config.getOrThrow<string>('INVOICES_SERVICE_URL');

    let response: Response;

    try {
      response = await fetch(
        `${invoicesUrl}/invoices/webhook`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-webhook-signature': signature,
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(10000),
        },
      );
    } catch {
      throw new ServiceUnavailableException(
        'Payment saved but invoice delivery failed. Retry confirmation.',
      );
    }

    if (!response.ok) {
      throw new ServiceUnavailableException(
        'Payment saved but invoice delivery failed. Retry confirmation.',
      );
    }

    return {
      message: 'Simulated payment confirmed',
      payment,
      invoice: await response.json(),
    };
  }
}
