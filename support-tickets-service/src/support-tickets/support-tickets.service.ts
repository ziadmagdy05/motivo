import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ServiceUnavailableException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { Model } from 'mongoose';
import { SupportTicket } from './schemas/support-ticket.schema';
import { CreateTicketDto } from './dto/support-ticket.dto';

export interface TicketUser {
  sub: string;
  role: string;
}

@Injectable()
export class SupportTicketsService {
  private readonly logger = new Logger('SupportTicketsService');

  constructor(
    @InjectModel(SupportTicket.name)
    private ticketModel: Model<SupportTicket>,
    private config: ConfigService,
  ) {}

  private async notify(
    userId: string,
    ticketId: string,
    title: string,
    message: string,
  ) {
    try {
      const url = this.config.getOrThrow<string>(
        'NOTIFICATIONS_SERVICE_URL',
      );

      const key = this.config.getOrThrow<string>(
        'NOTIFICATION_API_KEY',
      );

      const response = await fetch(
        `${url}/notifications`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-internal-api-key': key,
          },
          body: JSON.stringify({
            userId,
            title,
            message,
            source: 'support-tickets',
            referenceId: ticketId,
          }),
          signal: AbortSignal.timeout(5000),
        },
      );

      if (!response.ok) {
        this.logger.warn('Notification delivery failed');
      }
    } catch {
      this.logger.warn('Notifications Service unavailable');
    }
  }

  async create(
    dto: CreateTicketDto,
    user: TicketUser,
    token: string,
  ) {
    if (dto.reservationId) {
      const url = this.config.getOrThrow<string>(
        'RESERVATIONS_SERVICE_URL',
      );

      let response: Response;

      try {
        response = await fetch(
          `${url}/reservations/${dto.reservationId}`,
          {
            headers: { Authorization: token },
            signal: AbortSignal.timeout(5000),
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

      const reservation = (await response.json()) as {
        userId: string;
      };

      if (reservation.userId !== user.sub) {
        throw new NotFoundException('Reservation not found');
      }
    }

    const ticket = await this.ticketModel.create({
      userId: user.sub,
      reservationId: dto.reservationId || null,
      subject: dto.subject,
      status: 'open',
      messages: [
        {
          senderId: user.sub,
          senderRole: user.role,
          text: dto.message,
          timestamp: new Date(),
        },
      ],
    });

    await this.notify(
      ticket.userId,
      ticket._id.toString(),
      'Support ticket created',
      'Your support ticket has been received.',
    );

    return ticket;
  }

  async findAll(user: TicketUser) {
    const filter =
      user.role === 'admin' ? {} : { userId: user.sub };

    return this.ticketModel
      .find(filter)
      .sort({ updatedAt: -1 })
      .exec();
  }

  async findOne(id: string, user: TicketUser) {
    const filter =
      user.role === 'admin'
        ? { _id: id }
        : { _id: id, userId: user.sub };

    const ticket = await this.ticketModel.findOne(filter);

    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }

    return ticket;
  }

  async addMessage(
    id: string,
    text: string,
    user: TicketUser,
  ) {
    if (
      typeof text !== 'string' ||
      !text.trim() ||
      text.length > 1000
    ) {
      throw new BadRequestException('Invalid message');
    }

    const current = await this.findOne(id, user);

    if (current.status !== 'open') {
      throw new ConflictException('Ticket is closed');
    }

    const message = {
      senderId: user.sub,
      senderRole: user.role,
      text: text.trim(),
      timestamp: new Date(),
    };

    const ticket = await this.ticketModel.findOneAndUpdate(
      {
        _id: id,
        status: 'open',
        ...(user.role === 'admin'
          ? {}
          : { userId: user.sub }),
      },
      {
        $push: { messages: message },
      },
      {
        returnDocument: 'after',
        runValidators: true,
      },
    );

    if (!ticket) {
      throw new ConflictException('Could not add message');
    }

    if (user.role === 'admin') {
      await this.notify(
        ticket.userId,
        id,
        'New support reply',
        'Your support ticket has a new reply.',
      );
    }

    return message;
  }

  async close(id: string, user: TicketUser) {
    await this.findOne(id, user);

    return this.ticketModel.findOneAndUpdate(
      {
        _id: id,
        ...(user.role === 'admin'
          ? {}
          : { userId: user.sub }),
      },
      {
        status: 'closed',
      },
      {
        returnDocument: 'after',
      },
    );
  }
}
