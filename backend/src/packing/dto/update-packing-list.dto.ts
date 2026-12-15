import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreatePackingListDto } from './create-packing-list.dto';

/** Ubah header packing list (material tidak bisa diganti); hanya field yang dikirim yang diubah. */
export class UpdatePackingListDto extends PartialType(
  OmitType(CreatePackingListDto, ['materialItemId'] as const),
) {}
