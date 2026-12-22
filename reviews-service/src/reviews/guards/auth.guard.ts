import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { isMongoId } from 'class-validator';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authorization = request.headers.authorization;

    if (!authorization?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token required');
    }

    try {
      const payload = await this.jwtService.verifyAsync(
        authorization.substring(7),
        { algorithms: ['HS256'] },
      );

      if (
        !isMongoId(payload.sub) ||
        !['customer', 'admin'].includes(payload.role)
      ) {
        throw new Error('Invalid payload');
      }

      request.user = payload;
      return true;
    } catch {
      throw new UnauthorizedException(
        'Invalid or expired token',
      );
    }
  }
}