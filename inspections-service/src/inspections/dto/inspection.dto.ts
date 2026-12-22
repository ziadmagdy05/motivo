import {
  IsMongoId,
  IsIn,
  IsInt,
  Min,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateInspectionDto {
  @IsMongoId()
  contractId: string;

  @IsIn(['pickup', 'return'])
  type: string;

  @IsIn(['excellent', 'good', 'damaged'])
  condition: string;

  @IsInt()
  @Min(0)
  mileage: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
