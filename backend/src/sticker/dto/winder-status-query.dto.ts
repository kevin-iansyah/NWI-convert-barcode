import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsPositive, Max, Min } from 'class-validator';

/** Query untuk mengecek berapa stiker yang sudah dicetak pada satu winder roll (hari ini). */
export class WinderStatusQueryDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  materialItemId!: number;

  /** Boleh dikosongkan bila material hanya punya satu mesin. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  machineId?: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(9)
  lotBatch!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(999)
  winderNo!: number;
}
