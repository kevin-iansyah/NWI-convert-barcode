import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';

/** Bal di gudang yang masih bebas (belum dipakai packing list) untuk satu material. */
export class AvailableBalesQueryDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  materialItemId!: number;

  /** Sebagian Lot No. atau kode bal. */
  @IsOptional()
  @IsString()
  @MaxLength(40)
  search?: string;
}
