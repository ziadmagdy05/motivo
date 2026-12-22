import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { RentalContractsController } from './rental-contracts.controller';
import { RentalContractsService } from './rental-contracts.service';
import {
  RentalContract,
  RentalContractSchema,
} from './schemas/rental-contract.schema';
import { AdminGuard } from './guards/admin.guard';
import { MongoIdPipe } from './pipes/mongo-id.pipe';
import { LoggingInterceptor } from './interceptors/logging.interceptor';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: RentalContract.name,
        schema: RentalContractSchema,
      },
    ]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
      }),
    }),
  ],
  controllers: [RentalContractsController],
  providers: [
    RentalContractsService,
    AdminGuard,
    MongoIdPipe,
    LoggingInterceptor,
  ],
})
export class RentalContractsModule {}
