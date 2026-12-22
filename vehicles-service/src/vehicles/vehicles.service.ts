import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Vehicle } from './schemas/vehicle.schema';
import {
  CreateVehicleDto,
  UpdateVehicleDto,
  UpdateStatusDto,
} from './dto/vehicle.dto';
import { VehiclesGateway } from './vehicles.gateway';

@Injectable()
export class VehiclesService {
  constructor(
    @InjectModel(Vehicle.name)
    private vehicleModel: Model<Vehicle>,
    private vehiclesGateway: VehiclesGateway,
  ) {}

  async create(dto: CreateVehicleDto) {
    const vehicle = await this.vehicleModel.create(dto);

    this.vehiclesGateway.notifyChanged(
      vehicle._id.toString(),
      'created',
    );

    return vehicle;
  }

  async findAll() {
    return this.vehicleModel.find().exec();
  }

  async findOne(id: string) {
    const vehicle = await this.vehicleModel.findById(id);

    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }

    return vehicle;
  }

  async update(id: string, dto: UpdateVehicleDto) {
    const vehicle = await this.vehicleModel.findByIdAndUpdate(
      id,
      dto,
      {
        returnDocument: 'after',
        runValidators: true,
      },
    );

    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }

    this.vehiclesGateway.notifyChanged(id, 'updated');

    return vehicle;
  }

  async updateStatus(id: string, dto: UpdateStatusDto) {
    await this.findOne(id);

    const vehicle = await this.vehicleModel.findOneAndUpdate(
      {
        _id: id,
        status: { $ne: 'reserved' },
      },
      {
        status: dto.status,
      },
      {
        returnDocument: 'after',
        runValidators: true,
      },
    );

    if (!vehicle) {
      throw new ConflictException(
        'Vehicle is currently reserved',
      );
    }

    this.vehiclesGateway.notifyChanged(id, dto.status);

    return vehicle;
  }

  async reserve(id: string, reservationId: string) {
    const vehicle =
      await this.vehicleModel.findOneAndUpdate(
        {
          _id: id,
          status: 'available',
        },
        {
          $set: {
            status: 'reserved',
            reservationId,
          },
        },
        {
          returnDocument: 'after',
          runValidators: true,
        },
      );

    if (!vehicle) {
      await this.findOne(id);

      const existing =
        await this.vehicleModel.findOne({
          _id: id,
          status: 'reserved',
          reservationId,
        });

      if (existing) {
        return existing;
      }

      throw new ConflictException(
        'Vehicle is unavailable',
      );
    }

    this.vehiclesGateway.notifyChanged(
      id,
      'reserved',
    );

    return vehicle;
  }

  async release(id: string, reservationId: string) {
    const vehicle =
      await this.vehicleModel.findOneAndUpdate(
        {
          _id: id,
          status: 'reserved',
          reservationId,
        },
        {
          $set: {
            status: 'available',
            reservationId: null,
          },
        },
        {
          returnDocument: 'after',
          runValidators: true,
        },
      );

    if (!vehicle) {
      return this.findOne(id);
    }

    this.vehiclesGateway.notifyChanged(
      id,
      'available',
    );

    return vehicle;
  }

  async remove(id: string) {
    await this.findOne(id);

    const vehicle =
      await this.vehicleModel.findOneAndDelete({
        _id: id,
        status: { $ne: 'reserved' },
      });

    if (!vehicle) {
      throw new ConflictException(
        'Reserved vehicle cannot be deleted',
      );
    }

    this.vehiclesGateway.notifyChanged(id, 'deleted');

    return {
      message: 'Vehicle deleted successfully',
    };
  }
}