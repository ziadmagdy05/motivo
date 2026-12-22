import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ServiceUnavailableException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { Model, Types } from 'mongoose';
import { Reservation } from './schemas/reservation.schema';
import { CreateReservationDto } from './dto/create-reservation.dto';

interface VehicleResponse {
  brand: string;
  model: string;
  dailyRate: number;
  status: string;
}

@Injectable()
export class ReservationsService {
  private readonly logger = new Logger(
    'ReservationsService',
  );

  constructor(
    @InjectModel(Reservation.name)
    private reservationModel: Model<Reservation>,
    private configService: ConfigService,
  ) {}

  private async vehicleRequest(
    vehicleId: string,
    action: 'reserve' | 'release',
    reservationId: string,
  ): Promise<VehicleResponse> {
    const baseUrl = this.configService
      .getOrThrow<string>('VEHICLES_SERVICE_URL')
      .replace(/\/$/, '');

    const apiKey =
      this.configService.getOrThrow<string>('INTERNAL_API_KEY');

    let response: Response;

    try {
      response = await fetch(
        `${baseUrl}/vehicles/${vehicleId}/${action}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-internal-api-key': apiKey,
          },
          body: JSON.stringify({ reservationId }),
          signal: AbortSignal.timeout(10000),
        },
      );
    } catch {
      throw new ServiceUnavailableException(
        'Vehicles Service is unavailable',
      );
    }

    if (response.status === 404) {
      throw new NotFoundException('Vehicle not found');
    }

    if (response.status === 409) {
      throw new ConflictException(
        'Vehicle is unavailable',
      );
    }

    if (!response.ok) {
      throw new ServiceUnavailableException(
        'Vehicle operation failed',
      );
    }

    return (await response.json()) as VehicleResponse;
  }

  async create(userId: string, dto: CreateReservationDto) {
    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    if (startDate < today) {
      throw new BadRequestException(
        'Start date cannot be in the past',
      );
    }

    if (endDate <= startDate) {
      throw new BadRequestException(
        'End date must be after start date',
      );
    }

    const rentalDays = Math.ceil(
      (endDate.getTime() - startDate.getTime()) /
        (1000 * 60 * 60 * 24),
    );

    const reservationId = new Types.ObjectId();

    const vehicle = await this.vehicleRequest(
      dto.vehicleId,
      'reserve',
      reservationId.toString(),
    );

    try {
      return await this.reservationModel.create({
        _id: reservationId,
        userId,
        vehicleId: dto.vehicleId,
        vehicleName: `${vehicle.brand} ${vehicle.model}`,
        startDate,
        endDate,
        rentalDays,
        dailyRate: vehicle.dailyRate,
        totalPrice:
          Math.round(vehicle.dailyRate * rentalDays * 100) /
          100,
        status: 'confirmed',
      });
    } catch (error) {
      try {
        await this.vehicleRequest(
          dto.vehicleId,
          'release',
          reservationId.toString(),
        );
      } catch {
        this.logger.error(
          `Failed to release vehicle for reservation ${reservationId}`,
        );
      }

      throw error;
    }
  }

  async findAll(userId: string, role: string) {
    const filter =
      role === 'admin' ? {} : { userId };

    return this.reservationModel
      .find(filter)
      .sort({ createdAt: -1 })
      .exec();
  }

  async findOne(
    id: string,
    userId: string,
    role: string,
  ) {
    const filter =
      role === 'admin'
        ? { _id: id }
        : { _id: id, userId };

    const reservation =
      await this.reservationModel.findOne(filter);

    if (!reservation) {
      throw new NotFoundException(
        'Reservation not found',
      );
    }

    return reservation;
  }

  async cancel(
    id: string,
    userId: string,
    role: string,
  ) {
    const reservation = await this.findOne(
      id,
      userId,
      role,
    );

    if (reservation.status === 'cancelled') {
      return reservation;
    }

    await this.vehicleRequest(
      reservation.vehicleId,
      'release',
      reservation._id.toString(),
    );

    reservation.status = 'cancelled';

    return reservation.save();
  }
}