import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Req,
  Headers,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/review.dto';
import { AuthGuard } from './guards/auth.guard';
import { AdminGuard } from './guards/admin.guard';
import { MongoIdPipe } from './pipes/mongo-id.pipe';
import { LoggingInterceptor } from './interceptors/logging.interceptor';

interface AuthenticatedRequest {
  user: {
    sub: string;
    role: string;
  };
}

@Controller('reviews')
@UseInterceptors(LoggingInterceptor)
export class ReviewsController {
  constructor(
    private readonly reviewsService: ReviewsService,
  ) {}

  @Get()
  findAll() {
    return this.reviewsService.findAll();
  }

  @Get('vehicle/:id')
  findByVehicle(
    @Param('id', MongoIdPipe) id: string,
  ) {
    return this.reviewsService.findByVehicle(id);
  }

  @Get(':id')
  findOne(@Param('id', MongoIdPipe) id: string) {
    return this.reviewsService.findOne(id);
  }

  @Post()
  @UseGuards(AuthGuard)
  create(
    @Body() dto: CreateReviewDto,
    @Req() req: AuthenticatedRequest,
    @Headers('authorization') token: string,
  ) {
    return this.reviewsService.create(
      dto,
      req.user.sub,
      token,
    );
  }

  @Delete(':id')
  @UseGuards(AdminGuard)
  remove(@Param('id', MongoIdPipe) id: string) {
    return this.reviewsService.remove(id);
  }
}
