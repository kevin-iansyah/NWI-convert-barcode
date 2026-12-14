import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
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
import { MaterialItemService } from './material-item.service';
import { CreateMaterialItemDto } from './dto/create-material-item.dto';
import { UpdateMaterialItemDto } from './dto/update-material-item.dto';
import { UpdateMaterialItemActiveDto } from './dto/update-material-item-active.dto';

/* ==========================================================================
 * 1. HELPER
 * ========================================================================== */

/** Role yang boleh mengelola master material item dan melihat item nonaktif. */
const MANAGER_ROLES = [UserRole.SUPER_ADMIN, UserRole.ADMIN];

/** Ubah query string 'true'/'false' menjadi boolean; selain itu undefined (= semua). */
const boolParam = (value?: string) =>
  value === 'true' ? true : value === 'false' ? false : undefined;

/* ==========================================================================
 * 2. CONTROLLER
 * ========================================================================== */

@Controller('material-item')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MaterialItemController {
  constructor(private readonly service: MaterialItemService) {}

  // --- Daftar & detail ---

  /**
   * GET / - Daftar material item; berhalaman bila page/limit diberikan.
   * Non-admin (mis. OPERATOR) dipaksa hanya melihat item aktif.
   * Filter: search (Material Code / Product Name), isActive (true/false).
   */
  @Get()
  findAll(
    @CurrentUser() user: AuthUser,
    @Query('search') search?: string,
    @Query('isActive') isActive?: string,
    @Query('page', new ParseIntPipe({ optional: true })) page?: number,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
  ) {
    const isManager = MANAGER_ROLES.includes(user.role as UserRole);
    const filter = {
      search,
      isActive: isManager ? boolParam(isActive) : true,
    };

    return page !== undefined || limit !== undefined
      ? this.service.findPage(filter, page, limit)
      : this.service.findAll(filter);
  }

  /** GET /symbols/used - Simbol legenda yang sudah dipakai material item (ADMIN, SUPER_ADMIN). */
  @Get('symbols/used')
  @Roles(...MANAGER_ROLES)
  findUsedSymbols() {
    return this.service.findUsedSymbols();
  }

  /** GET /:id - Detail satu material item. */
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  // --- Kelola master ---

  /** POST / - Tambah material item baru (ADMIN, SUPER_ADMIN). */
  @Post()
  @Roles(...MANAGER_ROLES)
  create(@Body() dto: CreateMaterialItemDto) {
    return this.service.create(dto);
  }

  /** PATCH /:id - Ubah data material item (ADMIN, SUPER_ADMIN). */
  @Patch(':id')
  @Roles(...MANAGER_ROLES)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMaterialItemDto,
  ) {
    return this.service.update(id, dto);
  }

  /** PATCH /:id/active - Aktifkan/nonaktifkan material item (ADMIN, SUPER_ADMIN). */
  @Patch(':id/active')
  @Roles(...MANAGER_ROLES)
  setActive(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMaterialItemActiveDto,
  ) {
    return this.service.setActive(id, dto.isActive);
  }
}
