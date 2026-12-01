import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MaterialItem } from '../material-item/entities/material-item.entity';
import { User } from '../user/entities/user.entity';
import { LotCounter } from './entities/lot-counter.entity';
import { Sticker } from './entities/sticker.entity';
import { StickerLog } from './entities/sticker-log.entity';
import { StickerController } from './sticker.controller';
import { StickerService } from './sticker.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Sticker, StickerLog, LotCounter, MaterialItem, User]),
  ],
  controllers: [StickerController],
  providers: [StickerService],
  exports: [StickerService],
})
export class StickerModule {}
