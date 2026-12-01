import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MaterialItem } from './entities/material-item.entity';
import { Machine } from 'src/machine/entities/machine.entity';
import { MaterialItemController } from './material-item.controller';
import { MaterialItemService } from './material-item.service';

@Module({
  imports: [TypeOrmModule.forFeature([MaterialItem, Machine])],
  controllers: [MaterialItemController],
  providers: [MaterialItemService],
  exports: [MaterialItemService],
})
export class MaterialItemModule {}
