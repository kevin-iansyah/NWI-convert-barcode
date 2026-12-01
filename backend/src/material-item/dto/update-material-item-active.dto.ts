import { IsBoolean } from 'class-validator';

export class UpdateMaterialItemActiveDto {
  @IsBoolean()
  isActive!: boolean;
}
