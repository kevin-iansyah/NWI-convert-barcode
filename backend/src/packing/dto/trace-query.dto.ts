import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/** Telusuri satu Lot No.: posisinya di label, gudang, dan packing list. */
export class TraceQueryDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  lotNo!: string;

  /** Disarankan bila Lot No. bisa dipakai lebih dari satu material. */
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(50)
  materialCode?: string;
}
