import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trimString } from 'src/common/transformers/trim.transformer';

/** Alasan wajib untuk membatalkan packing list. */
export class CancelPackingDto {
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  reason!: string;
}
