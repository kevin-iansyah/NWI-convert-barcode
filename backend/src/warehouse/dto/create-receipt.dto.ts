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

/** Batas jumlah bal per penerimaan dan roll per bal (mencegah salah ketik yang ekstrem). */
export const MAX_BALES_PER_RECEIPT = 100;
export const MAX_ROLLS_PER_BALE = 200;

/** Rapikan tiap Lot No.: buang spasi di tepi. */
const trimEach = ({ value }: { value: unknown }) =>
  Array.isArray(value)
    ? value.map((v) => (typeof v === 'string' ? v.trim() : v))
    : value;

export class ReceiptBaleDto {
  /** Lot No. lengkap isi bal (mis. 216112-22010-102), urut sesuai input. */
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_ROLLS_PER_BALE)
  @Transform(trimEach)
  @IsString({ each: true })
  @Matches(/^\S+$/, { each: true, message: 'Lot No. tidak boleh mengandung spasi' })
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
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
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
