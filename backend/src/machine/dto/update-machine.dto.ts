import { PartialType } from '@nestjs/mapped-types';
import { CreateMachineDto } from './create-machine.dto';

/** Semua field opsional; hanya yang dikirim yang diubah. */
export class UpdateMachineDto extends PartialType(CreateMachineDto) {}
