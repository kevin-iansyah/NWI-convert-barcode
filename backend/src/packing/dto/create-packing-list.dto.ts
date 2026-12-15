import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreatePackingListDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  materialItemId!: number;

  /** Nama produk di dokumen; kosong = pakai Product Name dari master material. */
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(150)
  productName?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  invoiceNo?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  poNo?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(50)
  containerNo?: string;

  /** YYYY-MM-DD; kirim null untuk mengosongkan. */
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'deliveryDate harus berformat YYYY-MM-DD',
  })
  deliveryDate?: string | null;

  /** Nomor bal pertama pada dokumen (default 1). */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(99999)
  startNo?: number;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(50)
  signerLeft?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(50)
  signerRight?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(255)
  note?: string;
}
