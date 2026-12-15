import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Matches } from 'class-validator';
import { PaginationQueryDto } from 'src/common/pagination/pagination';
import { PackingStatus } from '../packing.enums';

/** Query daftar packing list: paginasi + filter. Semua filter opsional. */
export class ListPackingQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(PackingStatus)
  status?: PackingStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  materialItemId?: number;

  /** Cari nomor packing list, Invoice, PO, Container, atau nama produk. */
  @IsOptional()
  @IsString()
  search?: string;

  /** Awal rentang tanggal kirim (YYYY-MM-DD). */
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'dateFrom harus berformat YYYY-MM-DD',
  })
  dateFrom?: string;

  /** Akhir rentang tanggal kirim (YYYY-MM-DD), inklusif. */
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'dateTo harus berformat YYYY-MM-DD',
  })
  dateTo?: string;
}
