import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { Model } from 'mongoose';
import { Review } from './schemas/review.schema';
import { CreateReviewDto } from './dto/review.dto';

interface ReservationResponse {
  userId: string;
  vehicleId: string;
  vehicleName: string;
  status: string;
}

@Injectable()
export class ReviewsService {
  constructor(
    @InjectModel(Review.name)
    private reviewModel: Model<Review>,
    private config: ConfigService,
  ) {}

  async create(
    dto: CreateReviewDto,
    userId: string,
    token: string,
  ) {
    if (dto.comment.trim().length < 3) {
      throw new BadRequestException(
        'Comment must contain at least three characters',
      );
    }

    const url = this.config.getOrThrow<string>(
      'RESERVATIONS_SERVICE_URL',
    );

    let response: Response;

    try {
      response = await fetch(
        `${url}/reservations/${dto.reservationId}`,
        {
          headers: { Authorization: token },
          signal: AbortSignal.timeout(10000),
        },
      );
    } catch {
      throw new ServiceUnavailableException(
        'Reservations Service unavailable',
      );
    }

    if (response.status === 404) {
      throw new NotFoundException('Reservation not found');
    }

    if (!response.ok) {
      throw new ServiceUnavailableException(
        'Could not retrieve reservation',
      );
    }

    const reservation =
      (await response.json()) as ReservationResponse;

    if (reservation.userId !== userId) {
      throw new NotFoundException('Reservation not found');
    }

    if (reservation.status !== 'confirmed') {
      throw new ConflictException(
        'Only confirmed reservations can be reviewed',
      );
    }

    try {
      return await this.reviewModel.create({
        reservationId: dto.reservationId,
        userId,
        vehicleId: reservation.vehicleId,
        vehicleName: reservation.vehicleName,
        rating: dto.rating,
        comment: dto.comment.trim(),
      });
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException(
          'Reservation has already been reviewed',
        );
      }

      throw error;
    }
  }

  async findAll() {
    return this.reviewModel
      .find()
      .select('vehicleId vehicleName rating comment createdAt')
      .sort({ createdAt: -1 })
      .exec();
  }

  async findOne(id: string) {
    const review = await this.reviewModel
      .findById(id)
      .select('vehicleId vehicleName rating comment createdAt');

    if (!review) {
      throw new NotFoundException('Review not found');
    }

    return review;
  }

  async findByVehicle(vehicleId: string) {
    return this.reviewModel
      .find({ vehicleId })
      .select('vehicleId vehicleName rating comment createdAt')
      .exec();
  }

  async remove(id: string) {
    const review = await this.reviewModel.findByIdAndDelete(id);

    if (!review) {
      throw new NotFoundException('Review not found');
    }

    return {
      message: 'Review deleted successfully',
    };
  }
}
