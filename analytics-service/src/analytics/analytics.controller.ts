import {
  Controller,
  Get,
  Post,
  Sse,
  Body,
  Param,
  Headers,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { RefreshAnalyticsDto } from './dto/analytics.dto';
import { AdminGuard } from './guards/admin.guard';
import { MongoIdPipe } from './pipes/mongo-id.pipe';
import { LoggingInterceptor } from './interceptors/logging.interceptor';

@Controller('analytics')
@UseGuards(AdminGuard)
@UseInterceptors(LoggingInterceptor)
export class AnalyticsController {
  constructor(
    private analyticsService: AnalyticsService,
  ) {}

  @Sse('stream')
  stream() {
    return this.analyticsService.stream();
  }

  @Get('latest')
  latest() {
    return this.analyticsService.latest();
  }

  @Get()
  findAll() {
    return this.analyticsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', MongoIdPipe) id: string) {
    return this.analyticsService.findOne(id);
  }

  @Post('refresh')
  refresh(
    @Body() dto: RefreshAnalyticsDto,
    @Headers('authorization') token: string,
  ) {
    return this.analyticsService.refresh(dto, token);
  }
}
