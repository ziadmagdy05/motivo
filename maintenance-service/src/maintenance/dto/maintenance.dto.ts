import { IsMongoId, IsString, MinLength, MaxLength } from 'class-validator';

export class CreateMaintenanceDto {
  @IsMongoId()
  vehicleId: string;

  @IsMongoId()
  branchId: string;

  @IsString()
  @MinLength(3)
  @MaxLength(500)
  issue: string;
}
