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
import { Inspection } from './schemas/inspection.schema';
import { CreateInspectionDto } from './dto/inspection.dto';

interface ContractResponse {
  vehicleId: string;
  vehicleName: string;
  status: string;
}

@Injectable()
export class InspectionsService {
  constructor(
    @InjectModel(Inspection.name)
    private inspectionModel: Model<Inspection>,
    private config: ConfigService,
  ) {}

  async create(dto: CreateInspectionDto, token: string) {
    const contractsUrl =
      this.config.getOrThrow<string>('RENTAL_CONTRACTS_SERVICE_URL');

    let response: Response;

    try {
      response = await fetch(
        `${contractsUrl}/rental-contracts/${dto.contractId}`,
        {
          headers: { Authorization: token },
          signal: AbortSignal.timeout(10000),
        },
      );
    } catch {
      throw new ServiceUnavailableException(
        'Rental Contracts Service unavailable',
      );
    }

    if (response.status === 404) {
      throw new NotFoundException('Rental contract not found');
    }

    if (!response.ok) {
      throw new ServiceUnavailableException(
        'Could not retrieve rental contract',
      );
    }

    const contract =
      (await response.json()) as ContractResponse;

    if (contract.status !== 'active') {
      throw new ConflictException(
        'Rental contract must be active',
      );
    }

    if (dto.type === 'return') {
      const pickup = await this.inspectionModel.findOne({
        contractId: dto.contractId,
        type: 'pickup',
      });

      if (!pickup) {
        throw new ConflictException(
          'Pickup inspection must be recorded first',
        );
      }

      if (dto.mileage < pickup.mileage) {
        throw new BadRequestException(
          'Return mileage cannot be lower than pickup mileage',
        );
      }
    }

    try {
      return await this.inspectionModel.create({
        contractId: dto.contractId,
        vehicleId: contract.vehicleId,
        vehicleName: contract.vehicleName,
        type: dto.type,
        condition: dto.condition,
        mileage: dto.mileage,
        notes: dto.notes || '',
        status: 'recorded',
      });
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException(
          'This inspection type already exists for the contract',
        );
      }

      throw error;
    }
  }

  async findAll() {
    return this.inspectionModel
      .find()
      .sort({ createdAt: -1 })
      .exec();
  }

  async findOne(id: string) {
    const inspection = await this.inspectionModel.findById(id);

    if (!inspection) {
      throw new NotFoundException('Inspection not found');
    }

    return inspection;
  }

  async findByContract(contractId: string) {
    return this.inspectionModel
      .find({ contractId })
      .exec();
  }
}
