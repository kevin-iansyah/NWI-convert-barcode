import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Matches } from 'class-validator';
import { PaginationQueryDto } from 'src/common/pagination/pagination';

/** Query daftar penerimaan gudang: paginasi (page, limit) + filter. Semua filter opsional. */
export class ListReceiptQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  materialItemId?: number;

  /** Cari nomor penerimaan, Material Code, atau Product Name. */
  @IsOptional()
  @IsString()
  search?: string;

  /** Awal rentang tanggal terima (YYYY-MM-DD, zona waktu pabrik). */
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'dateFrom harus berformat YYYY-MM-DD',
  })
  dateFrom?: string;

  /** Akhir rentang tanggal terima (YYYY-MM-DD, zona waktu pabrik), inklusif. */
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'dateTo harus berformat YYYY-MM-DD',
  })
  dateTo?: string;
}
