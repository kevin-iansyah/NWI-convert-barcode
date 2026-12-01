import { Transform, Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/** Rapikan kode warna: buang spasi dan jadikan huruf besar agar seragam di database. */
const hexUpper = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;

export class CreateMaterialItemDto {
  /** Tanpa spasi: isi barcode/QR berformat "<Material Code> <Lot No.>" dipecah di spasi. */
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  @Matches(/^\S+$/, { message: 'materialCode tidak boleh mengandung spasi' })
  materialCode!: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  productName!: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  spec!: string;

  /** Berat standar (kg), maksimal 2 desimal. */
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  weight!: number;

  /** Panjang standar (meter), maksimal 2 desimal. */
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  length!: number;

  /** Opsional; bila kosong memakai default entity. */
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(20)
  unit?: string;

  /** Opsional; bila kosong memakai default entity. */
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  manufacturer?: string;

  /** Warna kertas label dalam hex 6 digit, mis. #F6D35B. */
  @Transform(hexUpper)
  @Matches(/^#[0-9A-F]{6}$/, {
    message: 'paperColor harus berformat hex #RRGGBB (mis. #F6D35B)',
  })
  paperColor!: string;

  /** Nama warna untuk peringatan di UI, mis. Kuning. */
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  paperColorName!: string;

  /* ----- Setting No. Lot ----- */

  /** Id mesin yang dipakai untuk material ini; minimal satu, boleh lebih. */
  @IsArray()
  @ArrayNotEmpty({ message: 'machineIds minimal berisi satu mesin' })
  @ArrayUnique()
  @Type(() => Number)
  @IsInt({ each: true })
  @IsPositive({ each: true })
  machineIds!: number[];

  /** Jumlah roll kecil per bundle (angka pasti, mis. 4). */
  @Type(() => Number)
  @IsInt()
  @Min(1)
  rollsPerBundle!: number;

  /** Toleransi +/- jumlah roll per bundle; opsional, default 0 (harus pas). */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  rollsPerBundleTolerance?: number;
}
