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
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/payment.dto';
import { AdminGuard } from './guards/admin.guard';
import { MongoIdPipe } from './pipes/mongo-id.pipe';
import { LoggingInterceptor } from './interceptors/logging.interceptor';

@Controller('payments')
@UseGuards(AdminGuard)
@UseInterceptors(LoggingInterceptor)
export class PaymentsController {
  constructor(
    private readonly paymentsService: PaymentsService,
  ) {}

  @Get()
  findAll() {
    return this.paymentsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', MongoIdPipe) id: string) {
    return this.paymentsService.findOne(id);
  }

  @Post()
  create(
    @Body() dto: CreatePaymentDto,
    @Headers('authorization') token: string,
  ) {
    return this.paymentsService.create(dto, token);
  }

  @Patch(':id/confirm')
  confirm(
    @Param('id', MongoIdPipe) id: string,
    @Headers('authorization') token: string,
  ) {
    return this.paymentsService.confirm(id, token);
  }
}
