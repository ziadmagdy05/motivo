import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { MaintenanceController } from './maintenance.controller';
import { MaintenanceService } from './maintenance.service';
import { Maintenance, MaintenanceSchema } from './schemas/maintenance.schema';
import { AdminGuard } from './guards/admin.guard';
import { MongoIdPipe } from './pipes/mongo-id.pipe';
import { LoggingInterceptor } from './interceptors/logging.interceptor';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: Maintenance.name,
        schema: MaintenanceSchema,
      },
    ]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
      }),
    }),
  ],
  controllers: [MaintenanceController],
  providers: [
    MaintenanceService,
    AdminGuard,
    MongoIdPipe,
    LoggingInterceptor,
  ],
})
export class MaintenanceModule {}
