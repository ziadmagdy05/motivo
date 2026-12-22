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
import { NotificationsService } from './notifications.service';
import { CreateNotificationDto } from './dto/notification.dto';
import { AuthGuard } from './guards/auth.guard';
import { InternalGuard } from './guards/internal.guard';
import { MongoIdPipe } from './pipes/mongo-id.pipe';
import { LoggingInterceptor } from './interceptors/logging.interceptor';

interface AuthenticatedRequest {
  user: {
    sub: string;
    role: string;
  };
}

@Controller('notifications')
@UseInterceptors(LoggingInterceptor)
export class NotificationsController {
  constructor(
    private readonly notificationsService: NotificationsService,
  ) {}

  @Post()
  @UseGuards(InternalGuard)
  create(@Body() dto: CreateNotificationDto) {
    return this.notificationsService.create(dto);
  }

  @Get()
  @UseGuards(AuthGuard)
  findAll(@Req() request: AuthenticatedRequest) {
    return this.notificationsService.findAll(
      request.user.sub,
    );
  }

  @Get(':id')
  @UseGuards(AuthGuard)
  findOne(
    @Param('id', MongoIdPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.notificationsService.findOne(
      id,
      request.user.sub,
    );
  }

  @Patch(':id/read')
  @UseGuards(AuthGuard)
  markAsRead(
    @Param('id', MongoIdPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.notificationsService.markAsRead(
      id,
      request.user.sub,
    );
  }
}
