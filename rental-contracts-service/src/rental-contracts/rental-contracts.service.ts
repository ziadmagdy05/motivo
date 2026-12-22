import {
  Injectable,
  NotFoundException,
  ConflictException,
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
import { RentalContract } from './schemas/rental-contract.schema';
import {
  CreateContractDto,
  UpdateContractStatusDto,
} from './dto/rental-contract.dto';

interface ReservationResponse {
  userId: string;
  vehicleId: string;
  vehicleName: string;
  startDate: string;
  endDate: string;
  totalPrice: number;
  status: string;
}

interface PaymentResponse {
  _id: string;
  reservationId: string;
  status: string;
}

@Injectable()
export class RentalContractsService {
  private readonly events = new Subject<MessageEvent>();

  constructor(
    @InjectModel(RentalContract.name)
    private contractModel: Model<RentalContract>,
    private config: ConfigService,
  ) {}

  private async request<T>(
    url: string,
    token: string,
  ): Promise<T> {
    let response: Response;

    try {
      response = await fetch(url, {
        headers: { Authorization: token },
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      throw new ServiceUnavailableException(
        'Dependent microservice unavailable',
      );
    }

    if (response.status === 404) {
      throw new NotFoundException('Related resource not found');
    }

    if (!response.ok) {
      throw new ServiceUnavailableException(
        'Dependent microservice request failed',
      );
    }

    return (await response.json()) as T;
  }

  async create(dto: CreateContractDto, token: string) {
    const reservationsUrl =
      this.config.getOrThrow<string>('RESERVATIONS_SERVICE_URL');

    const paymentsUrl =
      this.config.getOrThrow<string>('PAYMENTS_SERVICE_URL');

    const reservation = await this.request<ReservationResponse>(
      `${reservationsUrl}/reservations/${dto.reservationId}`,
      token,
    );

    if (reservation.status !== 'confirmed') {
      throw new ConflictException(
        'Reservation must be confirmed',
      );
    }

    const payments = await this.request<PaymentResponse[]>(
      `${paymentsUrl}/payments`,
      token,
    );

    const payment = payments.find(
      (item) =>
        item.reservationId === dto.reservationId &&
        item.status === 'paid',
    );

    if (!payment) {
      throw new ConflictException(
        'Completed payment required',
      );
    }

    try {
      const contract = await this.contractModel.create({
        contractNumber: `CTR-${dto.reservationId.toUpperCase()}`,
        reservationId: dto.reservationId,
        paymentId: payment._id,
        userId: reservation.userId,
        vehicleId: reservation.vehicleId,
        vehicleName: reservation.vehicleName,
        startDate: new Date(reservation.startDate),
        endDate: new Date(reservation.endDate),
        totalPrice: reservation.totalPrice,
        status: 'issued',
      });

      this.events.next({
        type: 'contractUpdated',
        data: {
          contractId: contract._id.toString(),
          vehicleName: contract.vehicleName,
          status: contract.status,
        },
      });

      return contract;
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException(
          'Contract already exists for this reservation',
        );
      }

      throw error;
    }
  }

  async findAll() {
    return this.contractModel
      .find()
      .sort({ createdAt: -1 })
      .exec();
  }

  async findOne(id: string) {
    const contract = await this.contractModel.findById(id);

    if (!contract) {
      throw new NotFoundException('Contract not found');
    }

    return contract;
  }

  async updateStatus(
    id: string,
    dto: UpdateContractStatusDto,
  ) {
    await this.findOne(id);

    const requiredStatus =
      dto.status === 'active' ? 'issued' : 'active';

    const contract = await this.contractModel.findOneAndUpdate(
      {
        _id: id,
        status: requiredStatus,
      },
      {
        status: dto.status,
      },
      {
        returnDocument: 'after',
        runValidators: true,
      },
    );

    if (!contract) {
      throw new ConflictException(
        'Invalid contract status transition',
      );
    }

    this.events.next({
      type: 'contractUpdated',
      data: {
        contractId: id,
        vehicleName: contract.vehicleName,
        status: contract.status,
        timestamp: new Date().toISOString(),
      },
    });

    return contract;
  }

  stream(): Observable<MessageEvent> {
    return merge(
      of({
        type: 'connected',
        data: { message: 'Rental contract SSE connected' },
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
