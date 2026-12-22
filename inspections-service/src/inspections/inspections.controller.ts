import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Headers,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { InspectionsService } from './inspections.service';
import { CreateInspectionDto } from './dto/inspection.dto';
import { AdminGuard } from './guards/admin.guard';
import { MongoIdPipe } from './pipes/mongo-id.pipe';
import { LoggingInterceptor } from './interceptors/logging.interceptor';

@Controller('inspections')
@UseGuards(AdminGuard)
@UseInterceptors(LoggingInterceptor)
export class InspectionsController {
  constructor(
    private readonly inspectionsService: InspectionsService,
  ) {}

  @Get()
  findAll() {
    return this.inspectionsService.findAll();
  }

  @Get('contract/:id')
  findByContract(
    @Param('id', MongoIdPipe) id: string,
  ) {
    return this.inspectionsService.findByContract(id);
  }

  @Get(':id')
  findOne(@Param('id', MongoIdPipe) id: string) {
    return this.inspectionsService.findOne(id);
  }

  @Post()
  create(
    @Body() dto: CreateInspectionDto,
    @Headers('authorization') token: string,
  ) {
    return this.inspectionsService.create(dto, token);
  }
}
