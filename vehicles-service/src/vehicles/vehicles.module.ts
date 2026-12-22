import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { VehiclesController } from './vehicles.controller';
import { VehiclesService } from './vehicles.service';
import { VehiclesGateway } from './vehicles.gateway';
import { Vehicle, VehicleSchema } from './schemas/vehicle.schema';
import { AdminGuard } from './guards/admin.guard';
import { InternalGuard } from './guards/internal.guard';
import { MongoIdPipe } from './pipes/mongo-id.pipe';
import { LoggingInterceptor } from './interceptors/logging.interceptor';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: Vehicle.name,
        schema: VehicleSchema,
      },
    ]),

    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
      }),
    }),
  ],

  controllers: [VehiclesController],

  providers: [
    VehiclesService,
    VehiclesGateway,
    AdminGuard,
    InternalGuard,
    MongoIdPipe,
    LoggingInterceptor,
  ],
})
export class VehiclesModule {}