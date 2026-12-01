import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  ParseIntPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import {
  AuthUser,
  CurrentUser,
} from '../auth/decorators/current-user.decorator';
import { UserRole } from '../user/entities/user-role.enum';
import { MachineService } from './machine.service';
import { CreateMachineDto } from './dto/create-machine.dto';
import { UpdateMachineDto } from './dto/update-machine.dto';
import { UpdateMachineActiveDto } from './dto/update-machine-active.dto';

/* ==========================================================================
 * 1. HELPER
 * ========================================================================== */

/** Role yang boleh mengelola master mesin dan melihat mesin nonaktif. */
const MANAGER_ROLES = [UserRole.SUPER_ADMIN, UserRole.ADMIN];

/** Role yang boleh membaca daftar mesin (OPERATOR butuh untuk form cetak). */
const READ_ROLES = [...MANAGER_ROLES, UserRole.OPERATOR];

/** Ubah query string 'true'/'false' menjadi boolean; selain itu undefined (= semua). */
const boolParam = (value?: string) =>
  value === 'true' ? true : value === 'false' ? false : undefined;

/* ==========================================================================
 * 2. CONTROLLER
 * ========================================================================== */

@Controller('machine')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MachineController {
  constructor(private readonly machineService: MachineService) {}

  // --- Baca ---

  /**
   * GET / - Daftar mesin. Non-admin (mis. OPERATOR) dipaksa hanya melihat mesin aktif.
   * Filter: isActive (true/false).
   */
  @Get()
  @Roles(...READ_ROLES)
  findAll(@CurrentUser() user: AuthUser, @Query('isActive') isActive?: string) {
    const isManager = MANAGER_ROLES.includes(user.role);
    return this.machineService.findAll(isManager ? boolParam(isActive) : true);
  }

  /** GET /:id - Detail satu mesin. */
  @Get(':id')
  @Roles(...READ_ROLES)
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.machineService.findOne(id);
  }

  // --- Kelola master ---

  /** POST / - Tambah mesin baru (ADMIN, SUPER_ADMIN). */
  @Post()
  @Roles(...MANAGER_ROLES)
  create(@Body() dto: CreateMachineDto) {
    return this.machineService.create(dto);
  }

  /** PATCH /:id - Ubah data mesin (ADMIN, SUPER_ADMIN). */
  @Patch(':id')
  @Roles(...MANAGER_ROLES)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateMachineDto) {
    return this.machineService.update(id, dto);
  }

  /** PATCH /:id/active - Aktifkan/nonaktifkan mesin (ADMIN, SUPER_ADMIN). Pengganti hapus permanen. */
  @Patch(':id/active')
  @Roles(...MANAGER_ROLES)
  setActive(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMachineActiveDto,
  ) {
    return this.machineService.setActive(id, dto.isActive);
  }
}
