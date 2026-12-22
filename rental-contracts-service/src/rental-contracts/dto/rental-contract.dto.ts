import { IsMongoId, IsIn } from 'class-validator';

export class CreateContractDto {
  @IsMongoId()
  reservationId: string;
}

export class UpdateContractStatusDto {
  @IsIn(['active', 'completed'])
  status: string;
}
