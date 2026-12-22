import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'node:crypto';

@Injectable()
export class WebhookGuard implements CanActivate {
  constructor(
    private readonly config: ConfigService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();

    const signature =
      request.headers['x-webhook-signature'];

    if (
      typeof signature !== 'string' ||
      !/^[a-f0-9]{64}$/i.test(signature) ||
      !request.body
    ) {
      throw new UnauthorizedException(
        'Invalid webhook signature',
      );
    }

    const body = request.body;

    const canonical = JSON.stringify([
      body.event,
      body.paymentId,
      body.reservationId,
      body.userId,
      body.vehicleName,
      body.amount,
      body.currency,
      body.paidAt,
    ]);

    const secret =
      this.config.getOrThrow<string>('WEBHOOK_SECRET');

    const expected = createHmac('sha256', secret)
      .update(canonical)
      .digest();

    const provided = Buffer.from(signature, 'hex');

    if (!timingSafeEqual(provided, expected)) {
      throw new UnauthorizedException(
        'Invalid webhook signature',
      );
    }

    return true;
  }
}
