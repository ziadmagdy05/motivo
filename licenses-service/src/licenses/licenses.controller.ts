import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  Headers,
  Header,
  ParseIntPipe,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { LicensesService } from './licenses.service';
import {
  CreateLicenseDto,
  ReviewLicenseDto,
} from './dto/license.dto';
import { AdminGuard } from './guards/admin.guard';
import { MongoIdPipe } from './pipes/mongo-id.pipe';
import { LoggingInterceptor } from './interceptors/logging.interceptor';

@Controller('licenses')
@UseGuards(AdminGuard)
@UseInterceptors(LoggingInterceptor)
export class LicensesController {
  constructor(
    private readonly licensesService: LicensesService,
  ) {}

  @Get()
  findAll() {
    return this.licensesService.findAll();
  }

  @Get(':id/wait')
  @Header('Cache-Control', 'no-store')
  waitForUpdate(
    @Param('id', MongoIdPipe) id: string,
    @Query('since', ParseIntPipe) since: number,
  ) {
    return this.licensesService.waitForUpdate(id, since);
  }

  @Get(':id')
  findOne(@Param('id', MongoIdPipe) id: string) {
    return this.licensesService.findOne(id);
  }

  @Post()
  create(
    @Body() dto: CreateLicenseDto,
    @Headers('authorization') token: string,
  ) {
    return this.licensesService.create(dto, token);
  }

  @Patch(':id/review')
  review(
    @Param('id', MongoIdPipe) id: string,
    @Body() dto: ReviewLicenseDto,
  ) {
    return this.licensesService.review(id, dto);
  }
}
