import { PartialType } from '@nestjs/mapped-types';
import { CreateMaterialItemDto } from './create-material-item.dto';

/** Semua field opsional; hanya yang dikirim yang diubah. */
export class UpdateMaterialItemDto extends PartialType(
  CreateMaterialItemDto,
) {}
