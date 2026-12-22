import {
  IsString,
  IsInt,
  IsNumber,
  IsIn,
  IsOptional,
  IsUrl,
  IsNotEmpty,
  Min,
  Max,
} from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';

export class CreateVehicleDto {
  @IsString()
  @IsNotEmpty()
  brand: string;

  @IsString()
  @IsNotEmpty()
  model: string;

  @IsInt()
  @Min(1990)
  @Max(2100)
  year: number;

  @IsIn(['economy', 'sedan', 'suv', 'luxury', 'sports'])
  category: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  dailyRate: number;

  @IsIn(['automatic', 'manual'])
  transmission: string;

  @IsInt()
  @Min(2)
  @Max(15)
  seats: number;

  @IsOptional()
  @IsUrl({ require_protocol: true })
  imageUrl?: string;
}

export class UpdateVehicleDto extends PartialType(CreateVehicleDto) {}

export class UpdateStatusDto {
  @IsIn(['available', 'maintenance'])
  status: string;
}