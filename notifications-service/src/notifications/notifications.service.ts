import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Notification } from './schemas/notification.schema';
import { CreateNotificationDto } from './dto/notification.dto';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectModel(Notification.name)
    private notificationModel: Model<Notification>,
  ) {}

  async create(dto: CreateNotificationDto) {
    return this.notificationModel.create({
      ...dto,
      read: false,
    });
  }

  async findAll(userId: string) {
    return this.notificationModel
      .find({ userId })
      .sort({ createdAt: -1 })
      .exec();
  }

  async findOne(id: string, userId: string) {
    const notification =
      await this.notificationModel.findOne({
        _id: id,
        userId,
      });

    if (!notification) {
      throw new NotFoundException(
        'Notification not found',
      );
    }

    return notification;
  }

  async markAsRead(id: string, userId: string) {
    const notification =
      await this.notificationModel.findOneAndUpdate(
        {
          _id: id,
          userId,
        },
        {
          read: true,
        },
        {
          returnDocument: 'after',
        },
      );

    if (!notification) {
      throw new NotFoundException(
        'Notification not found',
      );
    }

    return notification;
  }
}
