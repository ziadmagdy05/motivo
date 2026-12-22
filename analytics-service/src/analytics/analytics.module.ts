import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import {
  AnalyticsSnapshot,
  AnalyticsSnapshotSchema,
} from './schemas/analytics.schema';
import { AdminGuard } from './guards/admin.guard';
import { MongoIdPipe } from './pipes/mongo-id.pipe';
import { LoggingInterceptor } from './interceptors/logging.interceptor';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: AnalyticsSnapshot.name,
        schema: AnalyticsSnapshotSchema,
      },
    ]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
      }),
    }),
  ],

  controllers: [AnalyticsController],

  providers: [
    AnalyticsService,
    AdminGuard,
    MongoIdPipe,
    LoggingInterceptor,
  ],
})
export class AnalyticsModule {}
