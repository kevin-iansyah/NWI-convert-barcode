import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';

/** Query roll yang tersedia (tercetak, belum masuk gudang) untuk satu material. */
export class AvailableRollsQueryDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  materialItemId!: number;

  /**
   * Sebagian atau seluruh Lot No. (mis. "22010" atau "216112-22010-102"). Hasilnya selalu daftar lengkap
   * winder roll yang cocok. Kosong = winder terbaru yang masih punya roll belum masuk gudang.
   */
  @IsOptional()
  @IsString()
  @MaxLength(40)
  search?: string;
}
