import {
  Controller,
  Get,
  Post,
  Patch,
  Sse,
  Body,
  Param,
  Headers,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { RentalContractsService } from './rental-contracts.service';
import {
  CreateContractDto,
  UpdateContractStatusDto,
} from './dto/rental-contract.dto';
import { AdminGuard } from './guards/admin.guard';
import { MongoIdPipe } from './pipes/mongo-id.pipe';
import { LoggingInterceptor } from './interceptors/logging.interceptor';

@Controller('rental-contracts')
@UseGuards(AdminGuard)
@UseInterceptors(LoggingInterceptor)
export class RentalContractsController {
  constructor(
    private readonly contractsService: RentalContractsService,
  ) {}

  @Sse('stream')
  stream() {
    return this.contractsService.stream();
  }

  @Get()
  findAll() {
    return this.contractsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', MongoIdPipe) id: string) {
    return this.contractsService.findOne(id);
  }

  @Post()
  create(
    @Body() dto: CreateContractDto,
    @Headers('authorization') token: string,
  ) {
    return this.contractsService.create(dto, token);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id', MongoIdPipe) id: string,
    @Body() dto: UpdateContractStatusDto,
  ) {
    return this.contractsService.updateStatus(id, dto);
  }
}
