import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MaterialItem } from './entities/material-item.entity';
import { MaterialItemController } from './material-item.controller';
import { MaterialItemService } from './material-item.service';

@Module({
  imports: [TypeOrmModule.forFeature([MaterialItem])],
  controllers: [MaterialItemController],
  providers: [MaterialItemService],
  exports: [MaterialItemService],
})
export class MaterialItemModule {}
