import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Req,
  Headers,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  SupportTicketsService,
  TicketUser,
} from './support-tickets.service';
import { SupportTicketsGateway } from './support-tickets.gateway';
import {
  CreateTicketDto,
  SendMessageDto,
} from './dto/support-ticket.dto';
import { AuthGuard } from './guards/auth.guard';
import { MongoIdPipe } from './pipes/mongo-id.pipe';
import { LoggingInterceptor } from './interceptors/logging.interceptor';

interface AuthenticatedRequest {
  user: TicketUser;
}

@Controller('support-tickets')
@UseGuards(AuthGuard)
@UseInterceptors(LoggingInterceptor)
export class SupportTicketsController {
  constructor(
    private ticketsService: SupportTicketsService,
    private ticketsGateway: SupportTicketsGateway,
  ) {}

  @Get()
  findAll(@Req() req: AuthenticatedRequest) {
    return this.ticketsService.findAll(req.user);
  }

  @Get(':id')
  findOne(
    @Param('id', MongoIdPipe) id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.ticketsService.findOne(id, req.user);
  }

  @Post()
  create(
    @Body() dto: CreateTicketDto,
    @Req() req: AuthenticatedRequest,
    @Headers('authorization') token: string,
  ) {
    return this.ticketsService.create(
      dto,
      req.user,
      token,
    );
  }

  @Post(':id/messages')
  async addMessage(
    @Param('id', MongoIdPipe) id: string,
    @Body() dto: SendMessageDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const message = await this.ticketsService.addMessage(
      id,
      dto.text,
      req.user,
    );

    this.ticketsGateway.broadcast(id, message);

    return message;
  }

  @Patch(':id/close')
  close(
    @Param('id', MongoIdPipe) id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.ticketsService.close(id, req.user);
  }
}
