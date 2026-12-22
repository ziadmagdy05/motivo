import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
  OnGatewayInit,
  WsException,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { Namespace, Socket } from 'socket.io';
import { isMongoId } from 'class-validator';
import {
  SupportTicketsService,
  TicketUser,
} from './support-tickets.service';

@WebSocketGateway({
  namespace: '/support-live',
  path: '/support-socket.io',
  transports: ['websocket'],
})
export class SupportTicketsGateway implements OnGatewayInit {
  constructor(
    private jwtService: JwtService,
    private ticketsService: SupportTicketsService,
  ) {}

  @WebSocketServer()
  server: Namespace;

  afterInit(namespace: Namespace) {
    namespace.use(async (socket, next) => {
      try {
        const user = await this.authenticate(socket);

        const expiresAt = (user as TicketUser & { exp?: number }).exp;

        if (typeof expiresAt === 'number') {
          const timer = setTimeout(
            () => socket.disconnect(true),
            Math.min(
              2147483647,
              Math.max(0, expiresAt * 1000 - Date.now()),
            ),
          );

          socket.once('disconnect', () => clearTimeout(timer));
        }

        next();
      } catch {
        next(new Error('Unauthorized'));
      }
    });
  }

  private async authenticate(
    socket: Socket,
  ): Promise<TicketUser> {
    const origin = socket.handshake.headers.origin;

    const allowedOrigin =
      process.env.FRONTEND_ORIGIN || 'http://localhost:3000';

    if (origin && origin !== allowedOrigin) {
      throw new WsException('Origin not allowed');
    }

    let token = socket.handshake.auth?.token;

    if (origin === allowedOrigin && typeof token !== 'string') {
      const cookies = socket.handshake.headers.cookie || '';

      const sessionCookie = cookies
        .split(';')
        .map((item) => item.trim())
        .find((item) => item.startsWith('motivo_token='));

      if (sessionCookie) {
        token = decodeURIComponent(
          sessionCookie.slice('motivo_token='.length),
        );
      }
    }

    if (typeof token !== 'string') {
      throw new WsException('Token required');
    }

    const user = await this.jwtService.verifyAsync(token, {
      algorithms: ['HS256'],
    });

    if (
      !isMongoId(user.sub) ||
      !['admin', 'customer'].includes(user.role)
    ) {
      throw new WsException('Unauthorized');
    }

    return user;
  }

  @SubscribeMessage('joinTicket')
  async joinTicket(
    @ConnectedSocket() socket: Socket,
    @MessageBody() body: { ticketId: string },
  ) {
    try {
      if (!isMongoId(body?.ticketId)) {
        throw new Error('Invalid ticket ID');
      }

      const user = await this.authenticate(socket);

      await this.ticketsService.findOne(
        body.ticketId,
        user,
      );

      await socket.join(`ticket:${body.ticketId}`);

      return {
        joined: true,
        ticketId: body.ticketId,
      };
    } catch {
      throw new WsException(
        'Ticket not found or inaccessible',
      );
    }
  }

  @SubscribeMessage('sendMessage')
  async sendMessage(
    @ConnectedSocket() socket: Socket,
    @MessageBody() body: {
      ticketId: string;
      text: string;
    },
  ) {
    try {
      if (!isMongoId(body?.ticketId)) {
        throw new Error('Invalid ticket ID');
      }

      const user = await this.authenticate(socket);

      const message =
        await this.ticketsService.addMessage(
          body.ticketId,
          body.text,
          user,
        );

      this.broadcast(body.ticketId, message);

      return { ok: true, message };
    } catch {
      throw new WsException(
        'Unable to send message',
      );
    }
  }

  broadcast(ticketId: string, message: object) {
    this.server
      .to(`ticket:${ticketId}`)
      .emit('newMessage', {
        ticketId,
        message,
      });
  }
}

