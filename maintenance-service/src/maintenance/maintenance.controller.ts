import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Headers,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { MaintenanceService } from './maintenance.service';
import { CreateMaintenanceDto } from './dto/maintenance.dto';
import { AdminGuard } from './guards/admin.guard';
import { MongoIdPipe } from './pipes/mongo-id.pipe';
import { LoggingInterceptor } from './interceptors/logging.interceptor';

@Controller('maintenance')
@UseGuards(AdminGuard)
@UseInterceptors(LoggingInterceptor)
export class MaintenanceController {
  constructor(
    private readonly maintenanceService: MaintenanceService,
  ) {}

  @Get()
  findAll() {
    return this.maintenanceService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', MongoIdPipe) id: string) {
    return this.maintenanceService.findOne(id);
  }

  @Post()
  create(
    @Body() dto: CreateMaintenanceDto,
    @Headers('authorization') token: string,
  ) {
    return this.maintenanceService.create(dto, token);
  }

  @Patch(':id/complete')
  complete(
    @Param('id', MongoIdPipe) id: string,
    @Headers('authorization') token: string,
  ) {
    return this.maintenanceService.complete(id, token);
  }
}
