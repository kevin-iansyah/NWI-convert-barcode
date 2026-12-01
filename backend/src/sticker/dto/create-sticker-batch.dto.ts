import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsOptional,
  IsPositive,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { MAX_STICKERS_PER_BATCH } from '../sticker.constants';

/** Isian per stiker. Kosongkan (kirim null/hilangkan) bila tidak diisi; angka minimal 0, tanpa maksimum. */
export class StickerEntryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  hole?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  addition?: number | null;
}

export class CreateStickerBatchDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  materialItemId!: number;

  /** User ber-role PIC; satu PIC untuk seluruh stiker dalam batch. */
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  picId!: number;

  /**
   * ① Mesin yang dipakai (harus termasuk mesin pada setting material).
   * Boleh dikosongkan bila material hanya punya satu mesin.
   */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  machineId?: number;

  /** ④ Lot (batch produksi), 1 digit: 1 sampai 9. */
  @Type(() => Number)
  @IsInt({ message: 'Lot harus berupa angka bulat' })
  @Min(1, { message: 'Lot minimal 1' })
  @Max(9, { message: 'Lot maksimal 9 (1 digit)' })
  lotBatch!: number;

  /** ⑥ Winder Roll (roll besar): 1 sampai 999. Input 1 menjadi 001, 11 menjadi 011. */
  @Type(() => Number)
  @IsInt({ message: 'Winder harus berupa angka bulat' })
  @Min(1, { message: 'Winder minimal 1' })
  @Max(999, { message: 'Winder maksimal 999 (3 digit)' })
  winderNo!: number;

  /** ⑦ Slitter, 1 digit: 1 sampai 9. */
  @Type(() => Number)
  @IsInt({ message: 'Slitter harus berupa angka bulat' })
  @Min(1, { message: 'Slitter minimal 1' })
  @Max(9, { message: 'Slitter maksimal 9 (1 digit)' })
  slitterNo!: number;

  /**
   * Satu elemen = satu stiker (satu roll kecil dalam bundle). Jumlah elemen harus sesuai
   * setting material: roll per bundle ± toleransi (dicek di service).
   */
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_STICKERS_PER_BATCH)
  @ValidateNested({ each: true })
  @Type(() => StickerEntryDto)
  items!: StickerEntryDto[];
}
