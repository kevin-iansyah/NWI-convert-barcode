import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { trimEach, trimString } from 'src/common/transformers/trim.transformer';

/** Batas jumlah bal per penerimaan dan roll per bal (mencegah salah ketik yang ekstrem). */
export const MAX_BALES_PER_RECEIPT = 100;
export const MAX_ROLLS_PER_BALE = 200;

export class ReceiptBaleDto {
  /** Lot No. lengkap isi bal (mis. 216112-22010-102), urut sesuai input. */
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_ROLLS_PER_BALE)
  @Transform(trimEach)
  @IsString({ each: true })
  @Matches(/^\S+$/, {
    each: true,
    message: 'Lot No. tidak boleh mengandung spasi',
  })
  lotNos!: string[];

  /** true = penerima mengonfirmasi jumlah roll di luar rentang setting (mis. bal terakhir tidak penuh). */
  @IsOptional()
  @IsBoolean()
  confirmed?: boolean;
}

export class CreateReceiptDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  materialItemId!: number;

  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(255)
  note?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_BALES_PER_RECEIPT)
  @ValidateNested({ each: true })
  @Type(() => ReceiptBaleDto)
  bales!: ReceiptBaleDto[];
}
