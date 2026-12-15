import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trimString } from 'src/common/transformers/trim.transformer';

/** Alasan wajib untuk membatalkan bal, dicatat di bal. */
export class CancelBaleDto {
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  reason!: string;
}
