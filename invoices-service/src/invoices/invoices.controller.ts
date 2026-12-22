import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  HttpCode,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { InvoicesService } from './invoices.service';
import { PaymentWebhookDto } from './dto/payment-webhook.dto';
import { AdminGuard } from './guards/admin.guard';
import { WebhookGuard } from './guards/webhook.guard';
import { MongoIdPipe } from './pipes/mongo-id.pipe';
import { LoggingInterceptor } from './interceptors/logging.interceptor';

@Controller('invoices')
@UseInterceptors(LoggingInterceptor)
export class InvoicesController {
  constructor(
    private readonly invoicesService: InvoicesService,
  ) {}

  @Get()
  @UseGuards(AdminGuard)
  findAll() {
    return this.invoicesService.findAll();
  }

  @Get(':id')
  @UseGuards(AdminGuard)
  findOne(@Param('id', MongoIdPipe) id: string) {
    return this.invoicesService.findOne(id);
  }

  @Post('webhook')
  @HttpCode(200)
  @UseGuards(WebhookGuard)
  handleWebhook(@Body() dto: PaymentWebhookDto) {
    return this.invoicesService.handleWebhook(dto);
  }
}
