import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { VehiclesService } from './vehicles.service';
import {
  CreateVehicleDto,
  UpdateVehicleDto,
  UpdateStatusDto,
} from './dto/vehicle.dto';
import { InternalReservationDto } from './dto/internal-reservation.dto';
import { AdminGuard } from './guards/admin.guard';
import { InternalGuard } from './guards/internal.guard';
import { MongoIdPipe } from './pipes/mongo-id.pipe';
import { LoggingInterceptor } from './interceptors/logging.interceptor';

@Controller('vehicles')
@UseInterceptors(LoggingInterceptor)
export class VehiclesController {
  constructor(
    private readonly vehiclesService: VehiclesService,
  ) {}

  @Get()
  findAll() {
    return this.vehiclesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', MongoIdPipe) id: string) {
    return this.vehiclesService.findOne(id);
  }

  @Post()
  @UseGuards(AdminGuard)
  create(@Body() dto: CreateVehicleDto) {
    return this.vehiclesService.create(dto);
  }

  @Patch(':id')
  @UseGuards(AdminGuard)
  update(
    @Param('id', MongoIdPipe) id: string,
    @Body() dto: UpdateVehicleDto,
  ) {
    return this.vehiclesService.update(id, dto);
  }

  @Patch(':id/status')
  @UseGuards(AdminGuard)
  updateStatus(
    @Param('id', MongoIdPipe) id: string,
    @Body() dto: UpdateStatusDto,
  ) {
    return this.vehiclesService.updateStatus(id, dto);
  }

  @Post(':id/reserve')
  @UseGuards(InternalGuard)
  reserve(
    @Param('id', MongoIdPipe) id: string,
    @Body() dto: InternalReservationDto,
  ) {
    return this.vehiclesService.reserve(
      id,
      dto.reservationId,
    );
  }

  @Post(':id/release')
  @UseGuards(InternalGuard)
  release(
    @Param('id', MongoIdPipe) id: string,
    @Body() dto: InternalReservationDto,
  ) {
    return this.vehiclesService.release(
      id,
      dto.reservationId,
    );
  }

  @Delete(':id')
  @UseGuards(AdminGuard)
  remove(@Param('id', MongoIdPipe) id: string) {
    return this.vehiclesService.remove(id);
  }
}