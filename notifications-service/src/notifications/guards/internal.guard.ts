import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { timingSafeEqual } from 'node:crypto';

@Injectable()
export class InternalGuard implements CanActivate {
  constructor(
    private readonly configService: ConfigService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();

    const providedKey =
      request.headers['x-internal-api-key'];

    const expectedKey =
      this.configService.getOrThrow<string>(
        'NOTIFICATION_API_KEY',
      );

    if (typeof providedKey !== 'string') {
      throw new UnauthorizedException(
        'Internal authorization required',
      );
    }

    const provided = Buffer.from(providedKey);
    const expected = Buffer.from(expectedKey);

    if (
      provided.length !== expected.length ||
      !timingSafeEqual(provided, expected)
    ) {
      throw new UnauthorizedException(
        'Invalid internal API key',
      );
    }

    return true;
  }
}
