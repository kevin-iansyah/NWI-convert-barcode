import { IsBoolean } from 'class-validator';

export class UpdateMachineActiveDto {
  @IsBoolean()
  isActive!: boolean;
}
