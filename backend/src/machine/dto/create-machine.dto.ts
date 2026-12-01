import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateMachineDto {
  /** Kode/identitas mesin untuk tampilan, mis. MC-001. */
  @Transform(trim)
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  machineCode!: string;

  /** Tepat 2 digit angka, dipakai sebagai Machine No. di Lot No. (mis. "21"). */
  @Transform(trim)
  @IsString()
  @Matches(/^\d{2}$/, { message: 'lotCode harus tepat 2 digit angka (mis. 21)' })
  lotCode!: string;
}
