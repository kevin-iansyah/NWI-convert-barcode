import {
  Body,
  Controller,
  Delete,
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
import { PackingService } from './packing.service';
import { AddBalesDto } from './dto/add-bales.dto';
import { AvailableBalesQueryDto } from './dto/available-bales-query.dto';
import { CancelPackingDto } from './dto/cancel-packing.dto';
import { CreatePackingListDto } from './dto/create-packing-list.dto';
import { ListPackingQueryDto } from './dto/list-packing-query.dto';
import { TraceQueryDto } from './dto/trace-query.dto';
import { UpdatePackingListDto } from './dto/update-packing-list.dto';

/** Role yang boleh menyusun packing list dan menelusuri lot. Samakan dengan modul gudang. */
const PACKING_ROLES = [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.OPERATOR];

/** Username pelaku untuk catatan. Sesuaikan dengan field yang ada di AuthUser proyek Anda. */
const actorOf = (user: AuthUser): string | null =>
  (user as { username?: string }).username ?? null;

@Controller('packing')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...PACKING_ROLES)
export class PackingController {
  constructor(private readonly service: PackingService) {}

  // --- Rute statis di atas rute ber-parameter ---

  /** GET /available-bales?materialItemId=&search= - Bal di gudang yang masih bebas untuk satu material. */
  @Get('available-bales')
  findAvailableBales(@Query() query: AvailableBalesQueryDto) {
    return this.service.findAvailableBales(query);
  }

  /** GET /trace?lotNo=&materialCode= - Posisi satu Lot No.: label, gudang, packing list. */
  @Get('trace')
  trace(@Query() query: TraceQueryDto) {
    return this.service.trace(query);
  }

  // --- Packing list ---

  /** POST /lists - Buat packing list draft. */
  @Post('lists')
  createList(@Body() dto: CreatePackingListDto, @CurrentUser() user: AuthUser) {
    return this.service.createList(dto, actorOf(user));
  }

  /** GET /lists - Daftar berhalaman. Filter: status, materialItemId, search, dateFrom, dateTo (tanggal kirim). */
  @Get('lists')
  findLists(@Query() query: ListPackingQueryDto) {
    return this.service.findLists(query);
  }

  /** GET /lists/:id - Detail lengkap dengan bal dan roll (dipakai layar dan cetak). */
  @Get('lists/:id')
  getDetail(@Param('id', ParseIntPipe) id: number) {
    return this.service.getDetail(id);
  }

  /** PATCH /lists/:id - Ubah header (draft atau final). */
  @Patch('lists/:id')
  updateHeader(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePackingListDto,
  ) {
    return this.service.updateHeader(id, dto);
  }

  /** POST /lists/:id/bales - Tambah bal: { lotNo } (seluruh bal-nya ikut) dan/atau { baleIds }. */
  @Post('lists/:id/bales')
  addBales(@Param('id', ParseIntPipe) id: number, @Body() dto: AddBalesDto) {
    return this.service.addBales(id, dto);
  }

  /** DELETE /lists/:id/bales/:baleId - Keluarkan bal dari packing list draft. */
  @Delete('lists/:id/bales/:baleId')
  removeBale(
    @Param('id', ParseIntPipe) id: number,
    @Param('baleId', ParseIntPipe) baleId: number,
  ) {
    return this.service.removeBale(id, baleId);
  }

  /** POST /lists/:id/finalize - Finalisasi: bal dan roll berstatus Dikirim, komposisi dikunci. */
  @Post('lists/:id/finalize')
  finalize(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.finalize(id, actorOf(user));
  }

  /** POST /lists/:id/cancel - Batalkan packing list; bal kembali bebas di gudang. Alasan wajib. */
  @Post('lists/:id/cancel')
  cancel(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CancelPackingDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.cancel(id, dto.reason, actorOf(user));
  }
}
