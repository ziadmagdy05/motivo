import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ReservationsService } from './reservations.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { AuthGuard } from './guards/auth.guard';
import { MongoIdPipe } from './pipes/mongo-id.pipe';
import { LoggingInterceptor } from './interceptors/logging.interceptor';

interface AuthenticatedRequest {
  user: {
    sub: string;
    role: string;
  };
}

@Controller('reservations')
@UseGuards(AuthGuard)
@UseInterceptors(LoggingInterceptor)
export class ReservationsController {
  constructor(
    private readonly reservationsService: ReservationsService,
  ) {}

  @Post()
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateReservationDto,
  ) {
    return this.reservationsService.create(
      request.user.sub,
      dto,
    );
  }

  @Get()
  findAll(@Req() request: AuthenticatedRequest) {
    return this.reservationsService.findAll(
      request.user.sub,
      request.user.role,
    );
  }

  @Get(':id')
  findOne(
    @Param('id', MongoIdPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.reservationsService.findOne(
      id,
      request.user.sub,
      request.user.role,
    );
  }

  @Patch(':id/cancel')
  cancel(
    @Param('id', MongoIdPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.reservationsService.cancel(
      id,
      request.user.sub,
      request.user.role,
    );
  }
}