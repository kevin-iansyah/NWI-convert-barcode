import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';
import { trimString } from 'src/common/transformers/trim.transformer';

/** Tambah bal ke packing list draft: lewat satu Lot No. (seluruh bal-nya ikut) dan/atau daftar id bal. */
export class AddBalesDto {
  /** Satu Lot No. (diketik atau dipindai); seluruh bal yang berisi roll ini ikut masuk. */
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(40)
  lotNo?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(200)
  @Type(() => Number)
  @IsInt({ each: true })
  @IsPositive({ each: true })
  baleIds?: number[];
}
