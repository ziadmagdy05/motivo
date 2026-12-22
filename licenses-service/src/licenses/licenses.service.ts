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
import { License } from './schemas/license.schema';
import {
  CreateLicenseDto,
  ReviewLicenseDto,
} from './dto/license.dto';

@Injectable()
export class LicensesService {
  constructor(
    @InjectModel(License.name)
    private licenseModel: Model<License>,
    private config: ConfigService,
  ) {}

  async create(dto: CreateLicenseDto, token: string) {
    const expiryDate = new Date(dto.expiryDate);

    if (expiryDate <= new Date()) {
      throw new BadRequestException('License has expired');
    }

    const baseUrl =
      this.config.getOrThrow<string>('CUSTOMERS_SERVICE_URL');

    let response: Response;

    try {
      response = await fetch(
        `${baseUrl}/customers/${dto.customerId}`,
        {
          headers: { Authorization: token },
          signal: AbortSignal.timeout(10000),
        },
      );
    } catch {
      throw new ServiceUnavailableException(
        'Customers Service unavailable',
      );
    }

    if (response.status === 404) {
      throw new NotFoundException('Customer not found');
    }

    if (!response.ok) {
      throw new ServiceUnavailableException(
        'Could not verify customer',
      );
    }

    const customer = (await response.json()) as {
      name: string;
      active: boolean;
    };

    if (!customer.active) {
      throw new ConflictException('Customer is inactive');
    }

    try {
      return await this.licenseModel.create({
        customerId: dto.customerId,
        customerName: customer.name,
        reference: dto.reference,
        expiryDate,
        status: 'pending',
        revision: 0,
      });
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException(
          'Customer already has a license record',
        );
      }

      throw error;
    }
  }

  async findAll() {
    return this.licenseModel.find().exec();
  }

  async findOne(id: string) {
    const license = await this.licenseModel.findById(id);

    if (!license) {
      throw new NotFoundException('License not found');
    }

    return license;
  }

  async review(id: string, dto: ReviewLicenseDto) {
    const current = await this.findOne(id);

    if (
      dto.status === 'approved' &&
      current.expiryDate <= new Date()
    ) {
      throw new BadRequestException(
        'Cannot approve an expired license',
      );
    }

    const license =
      await this.licenseModel.findByIdAndUpdate(
        id,
        {
          $set: {
            status: dto.status,
            reviewedAt: new Date(),
          },
          $inc: {
            revision: 1,
          },
        },
        {
          returnDocument: 'after',
          runValidators: true,
        },
      );

    if (!license) {
      throw new NotFoundException('License not found');
    }

    return license;
  }

  async waitForUpdate(id: string, since: number) {
    if (since < 0) {
      throw new BadRequestException(
        'Revision cannot be negative',
      );
    }

    const deadline = Date.now() + 20000;

    while (Date.now() < deadline) {
      const license = await this.findOne(id);

      if (license.revision !== since) {
        return {
          changed: true,
          license,
        };
      }

      await new Promise<void>((resolve) =>
        setTimeout(resolve, 500),
      );
    }

    const license = await this.findOne(id);

    return {
      changed: license.revision !== since,
      license,
    };
  }
}
