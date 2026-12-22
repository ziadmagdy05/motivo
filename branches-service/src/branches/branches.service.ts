import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Branch } from './schemas/branch.schema';
import { CreateBranchDto, UpdateBranchDto } from './dto/branch.dto';

@Injectable()
export class BranchesService {
  constructor(
    @InjectModel(Branch.name)
    private branchModel: Model<Branch>,
  ) {}

  async create(dto: CreateBranchDto) {
    return this.branchModel.create(dto);
  }

  async findAll() {
    return this.branchModel.find().exec();
  }

  async findOne(id: string) {
    const branch = await this.branchModel.findById(id);
    if (!branch) {
      throw new NotFoundException('Branch not found');
    }
    return branch;
  }

  async update(id: string, dto: UpdateBranchDto) {
    const branch = await this.branchModel.findByIdAndUpdate(
      id,
      dto,
      { returnDocument: 'after', runValidators: true },
    );

    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    return branch;
  }

  async remove(id: string) {
    const branch = await this.branchModel.findByIdAndUpdate(
      id,
      { active: false },
      { returnDocument: 'after' },
    );

    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    return { message: 'Branch deactivated', branch };
  }
}
