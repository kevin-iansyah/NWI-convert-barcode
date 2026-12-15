import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';
import { trimString } from 'src/common/transformers/trim.transformer';

/** Batas jumlah stiker per permintaan cetak ulang massal (cukup untuk beberapa winder roll sekaligus). */
export const MAX_REPRINT_PER_REQUEST = 200;

/** Cetak ulang beberapa stiker sekaligus (satu kelompok winder roll atau pilihan checkbox). */
export class ReprintStickersDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_REPRINT_PER_REQUEST)
  @ArrayUnique()
  @Type(() => Number)
  @IsInt({ each: true })
  @IsPositive({ each: true })
  ids!: number[];

  /** Alasan wajib, dicatat di log tiap stiker. */
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  reason!: string;
}
