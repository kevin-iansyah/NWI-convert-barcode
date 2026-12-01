import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsOptional,
  IsPositive,
  Matches,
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

  /** Opsional; default dari DEFAULT_LINE_CODE. Dua karakter huruf besar/angka. */
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @Matches(/^[0-9A-Z]{2}$/, {
    message: 'lineCode harus 2 karakter huruf besar/angka (mis. 01)',
  })
  lineCode?: string;

  /** Satu elemen = satu stiker; jumlah elemen = jumlah stiker yang dicetak. */
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_STICKERS_PER_BATCH)
  @ValidateNested({ each: true })
  @Type(() => StickerEntryDto)
  items!: StickerEntryDto[];
}
