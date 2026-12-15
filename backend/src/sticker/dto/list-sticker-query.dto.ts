import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Matches } from 'class-validator';
import { PaginationQueryDto } from 'src/common/pagination/pagination';
import { StickerStatus, StickerStock } from '../entities/sticker-status.enum';

/** Query daftar stiker: paginasi (page, limit) + filter. Semua filter opsional. */
export class ListStickerQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  materialItemId?: number;

  /** Cari sebagian Lot No. */
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(StickerStatus)
  status?: StickerStatus;

  /** Posisi logistik: PENDING (belum masuk gudang), IN_STOCK, atau SHIPPED. */
  @IsOptional()
  @IsEnum(StickerStock)
  stockStatus?: StickerStock;

  /** Awal rentang tanggal cetak (YYYY-MM-DD, zona waktu pabrik). */
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'dateFrom harus berformat YYYY-MM-DD',
  })
  dateFrom?: string;

  /** Akhir rentang tanggal cetak (YYYY-MM-DD, zona waktu pabrik), inklusif. */
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'dateTo harus berformat YYYY-MM-DD',
  })
  dateTo?: string;
}
