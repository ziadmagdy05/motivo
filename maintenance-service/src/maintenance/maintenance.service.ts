import {
  Injectable,
  NotFoundException,
  ConflictException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { Model } from 'mongoose';
import { Maintenance } from './schemas/maintenance.schema';
import { CreateMaintenanceDto } from './dto/maintenance.dto';

interface VehicleResponse {
  brand: string;
  model: string;
  status: string;
}

interface BranchResponse {
  name: string;
  active: boolean;
}

@Injectable()
export class MaintenanceService {
  constructor(
    @InjectModel(Maintenance.name)
    private maintenanceModel: Model<Maintenance>,
    private config: ConfigService,
  ) {}

  private async request<T>(
    url: string,
    token: string,
    method = 'GET',
    body?: object,
  ): Promise<T> {
    let response: Response;

    try {
      response = await fetch(url, {
        method,
        headers: {
          Authorization: token,
          'Content-Type': 'application/json',
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      throw new ServiceUnavailableException(
        'Dependent service unavailable',
      );
    }

    if (response.status === 404) {
      throw new NotFoundException('Related resource not found');
    }

    if (response.status === 409) {
      throw new ConflictException('Vehicle is unavailable');
    }

    if (!response.ok) {
      throw new ServiceUnavailableException(
        'Dependent service request failed',
      );
    }

    return (await response.json()) as T;
  }

  async create(dto: CreateMaintenanceDto, token: string) {
    const vehicleUrl =
      this.config.getOrThrow<string>('VEHICLES_SERVICE_URL');

    const branchUrl =
      this.config.getOrThrow<string>('BRANCHES_SERVICE_URL');

    const vehicle = await this.request<VehicleResponse>(
      `${vehicleUrl}/vehicles/${dto.vehicleId}`,
      token,
    );

    if (vehicle.status !== 'available') {
      throw new ConflictException(
        'Only available vehicles can enter maintenance',
      );
    }

    const branch = await this.request<BranchResponse>(
      `${branchUrl}/branches/${dto.branchId}`,
      token,
    );

    if (!branch.active) {
      throw new ConflictException('Branch is inactive');
    }

    let record;

    try {
      record = await this.maintenanceModel.create({
        vehicleId: dto.vehicleId,
        vehicleName: `${vehicle.brand} ${vehicle.model}`,
        branchId: dto.branchId,
        branchName: branch.name,
        issue: dto.issue,
        status: 'open',
      });
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException(
          'Vehicle already has an open maintenance record',
        );
      }

      throw error;
    }

    try {
      await this.request<VehicleResponse>(
        `${vehicleUrl}/vehicles/${dto.vehicleId}/status`,
        token,
        'PATCH',
        { status: 'maintenance' },
      );
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof ConflictException
      ) {
        await this.maintenanceModel.deleteOne({
          _id: record._id,
        });
      }

      throw error;
    }

    return record;
  }

  async findAll() {
    return this.maintenanceModel
      .find()
      .sort({ createdAt: -1 })
      .exec();
  }

  async findOne(id: string) {
    const record = await this.maintenanceModel.findById(id);

    if (!record) {
      throw new NotFoundException(
        'Maintenance record not found',
      );
    }

    return record;
  }

  async complete(id: string, token: string) {
    const record = await this.findOne(id);

    if (record.status === 'completed') {
      return record;
    }

    const vehicleUrl =
      this.config.getOrThrow<string>('VEHICLES_SERVICE_URL');

    await this.request<VehicleResponse>(
      `${vehicleUrl}/vehicles/${record.vehicleId}/status`,
      token,
      'PATCH',
      { status: 'available' },
    );

    record.status = 'completed';
    record.completedAt = new Date();

    return record.save();
  }
}
