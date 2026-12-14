import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MaterialItem } from '../material-item/entities/material-item.entity';
import { Sticker } from '../sticker/entities/sticker.entity';
import { Bale } from './entities/bale.entity';
import { WarehouseReceipt } from './entities/warehouse-receipt.entity';
import { WarehouseController } from './warehouse.controller';
import { WarehouseService } from './warehouse.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([WarehouseReceipt, Bale, Sticker, MaterialItem]),
  ],
  controllers: [WarehouseController],
  providers: [WarehouseService],
  exports: [WarehouseService],
})
export class WarehouseModule {}
