import {
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  MessageEvent,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { Model } from 'mongoose';
import {
  Observable,
  Subject,
  merge,
  of,
  interval,
  map,
} from 'rxjs';
import { AnalyticsSnapshot } from './schemas/analytics.schema';
import { RefreshAnalyticsDto } from './dto/analytics.dto';

interface VehicleData {
  status: string;
}

interface ReservationData {
  status: string;
}

interface PaymentData {
  status: string;
  amount: number;
}

interface ReviewData {
  rating: number;
}

@Injectable()
export class AnalyticsService {
  private readonly events = new Subject<MessageEvent>();

  constructor(
    @InjectModel(AnalyticsSnapshot.name)
    private analyticsModel: Model<AnalyticsSnapshot>,
    private config: ConfigService,
  ) {}

  private async getData<T>(
    envName: string,
    path: string,
    token: string,
  ): Promise<T[]> {
    const baseUrl =
      this.config.getOrThrow<string>(envName);

    let response: Response;

    try {
      response = await fetch(
        `${baseUrl}${path}`,
        {
          headers: {
            Authorization: token,
          },
          signal: AbortSignal.timeout(10000),
        },
      );
    } catch {
      throw new ServiceUnavailableException(
        `Could not connect to ${envName}`,
      );
    }

    if (!response.ok) {
      throw new ServiceUnavailableException(
        `Request failed for ${envName}`,
      );
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
      throw new ServiceUnavailableException(
        `Invalid response from ${envName}`,
      );
    }

    return data as T[];
  }

  async refresh(
    dto: RefreshAnalyticsDto,
    token: string,
  ) {
    const [
      vehicles,
      reservations,
      payments,
      reviews,
    ] = await Promise.all([
      this.getData<VehicleData>(
        'VEHICLES_SERVICE_URL',
        '/vehicles',
        token,
      ),
      this.getData<ReservationData>(
        'RESERVATIONS_SERVICE_URL',
        '/reservations',
        token,
      ),
      this.getData<PaymentData>(
        'PAYMENTS_SERVICE_URL',
        '/payments',
        token,
      ),
      this.getData<ReviewData>(
        'REVIEWS_SERVICE_URL',
        '/reviews',
        token,
      ),
    ]);

    const paid = payments.filter(
      (payment) => payment.status === 'paid',
    );

    const revenue =
      Math.round(
        paid.reduce(
          (sum, payment) => sum + payment.amount,
          0,
        ) * 100,
      ) / 100;

    const averageRating =
      reviews.length > 0
        ? Math.round(
            reviews.reduce(
              (sum, review) => sum + review.rating,
              0,
            ) / reviews.length * 100,
          ) / 100
        : 0;

    const snapshot =
      await this.analyticsModel.create({
        label: dto.label || 'Dashboard refresh',
        totalVehicles: vehicles.length,
        availableVehicles: vehicles.filter(
          (vehicle) => vehicle.status === 'available',
        ).length,
        reservedVehicles: vehicles.filter(
          (vehicle) => vehicle.status === 'reserved',
        ).length,
        maintenanceVehicles: vehicles.filter(
          (vehicle) => vehicle.status === 'maintenance',
        ).length,
        totalReservations: reservations.length,
        confirmedReservations: reservations.filter(
          (reservation) => reservation.status === 'confirmed',
        ).length,
        cancelledReservations: reservations.filter(
          (reservation) => reservation.status === 'cancelled',
        ).length,
        paidPayments: paid.length,
        totalRevenue: revenue,
        totalReviews: reviews.length,
        averageRating,
        generatedAt: new Date(),
      });

    this.events.next({
      type: 'analyticsUpdated',
      data: snapshot.toObject(),
    });

    return snapshot;
  }

  async findAll() {
    return this.analyticsModel
      .find()
      .sort({ generatedAt: -1 })
      .limit(50)
      .exec();
  }

  async latest() {
    return this.analyticsModel
      .findOne()
      .sort({ generatedAt: -1 })
      .exec();
  }

  async findOne(id: string) {
    const snapshot =
      await this.analyticsModel.findById(id);

    if (!snapshot) {
      throw new NotFoundException(
        'Analytics snapshot not found',
      );
    }

    return snapshot;
  }

  stream(): Observable<MessageEvent> {
    return merge(
      of({
        type: 'connected',
        data: { message: 'Analytics SSE connected' },
      }),
      this.events.asObservable(),
      interval(15000).pipe(
        map(() => ({
          type: 'heartbeat',
          data: {
            timestamp: new Date().toISOString(),
          },
        })),
      ),
    );
  }
}
