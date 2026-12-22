import {
  Injectable,
  NotFoundException,
  ConflictException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { Model } from 'mongoose';
import { Customer } from './schemas/customer.schema';
import {
  CreateCustomerDto,
  UpdateCustomerDto,
} from './dto/customer.dto';

@Injectable()
export class CustomersService {
  constructor(
    @InjectModel(Customer.name)
    private customerModel: Model<Customer>,
    private config: ConfigService,
  ) {}

  async create(dto: CreateCustomerDto) {
    try {
      return await this.customerModel.create(dto);
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException(
          'Customer profile already exists',
        );
      }

      throw error;
    }
  }

  async findAll() {
    return this.customerModel.find().exec();
  }

  async findOne(id: string) {
    const customer = await this.customerModel.findById(id);

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    return customer;
  }

  async update(id: string, dto: UpdateCustomerDto) {
    const customer = await this.customerModel.findByIdAndUpdate(
      id,
      dto,
      {
        returnDocument: 'after',
        runValidators: true,
      },
    );

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    return customer;
  }

  async remove(id: string) {
    const customer = await this.customerModel.findByIdAndUpdate(
      id,
      { active: false },
      { returnDocument: 'after' },
    );

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    return {
      message: 'Customer deactivated',
      customer,
    };
  }

  async getReservations(id: string, token: string) {
    const customer = await this.findOne(id);

    const reservationsUrl =
      this.config.getOrThrow<string>('RESERVATIONS_SERVICE_URL');

    let response: Response;

    try {
      response = await fetch(
        `${reservationsUrl}/reservations`,
        {
          headers: {
            Authorization: token,
          },
          signal: AbortSignal.timeout(10000),
        },
      );
    } catch {
      throw new ServiceUnavailableException(
        'Reservations Service unavailable',
      );
    }

    if (!response.ok) {
      throw new ServiceUnavailableException(
        'Could not retrieve reservations',
      );
    }

    const reservations = (await response.json()) as {
      userId: string;
    }[];

    return reservations.filter(
      (reservation) => reservation.userId === customer.userId,
    );
  }
}
