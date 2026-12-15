import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MaterialItem } from '../material-item/entities/material-item.entity';
import { Sticker } from '../sticker/entities/sticker.entity';
import { Bale } from '../warehouse/entities/bale.entity';
import { WarehouseReceipt } from '../warehouse/entities/warehouse-receipt.entity';
import { PackingList } from './entities/packing-list.entity';
import { PackingController } from './packing.controller';
import { PackingService } from './packing.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PackingList,
      Bale,
      WarehouseReceipt,
      Sticker,
      MaterialItem,
    ]),
  ],
  controllers: [PackingController],
  providers: [PackingService],
  exports: [PackingService],
})
export class PackingModule {}
