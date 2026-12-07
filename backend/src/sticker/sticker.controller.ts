import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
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
import { StickerService } from './sticker.service';
import { CreateStickerBatchDto } from './dto/create-sticker-batch.dto';
import { ListStickerQueryDto } from './dto/list-sticker-query.dto';
import { ReprintStickersDto } from './dto/reprint-stickers.dto';
import { StickerReasonDto } from './dto/sticker-reason.dto';
import { WinderStatusQueryDto } from './dto/winder-status-query.dto';

/* ==========================================================================
 * 1. HELPER
 * ========================================================================== */

/** Role yang boleh mencetak, mencari, reprint, dan void stiker. */
const PRINT_ROLES = [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.OPERATOR];

/** Username pelaku untuk log. Sesuaikan dengan field yang ada di AuthUser proyek Anda. */
const actorOf = (user: AuthUser): string | null =>
  (user as { username?: string }).username ?? null;

/* ==========================================================================
 * 2. CONTROLLER
 * ========================================================================== */

@Controller('sticker')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...PRINT_ROLES)
export class StickerController {
  constructor(private readonly service: StickerService) {}

  // --- Cetak ---

  /**
   * POST /batch - Cetak satu winder roll: buat n stiker sekaligus (n = jumlah items, harus sesuai
   * roll kecil per winder roll ± toleransi pada material). Input: materialItemId, picId, machineId (opsional bila
   * material hanya punya satu mesin), lotBatch, winderNo, slitterNo, items.
   * Mengembalikan stiker lengkap dengan Lot No. (frontend memakai hasil ini untuk preview dan cetak,
   * bukan nomor buatan sendiri).
   */
  @Post('batch')
  createBatch(@Body() dto: CreateStickerBatchDto) {
    return this.service.createBatch(dto);
  }

  // --- Daftar & pencarian (rute statis harus di atas ':id') ---

  /** GET / - Daftar stiker berhalaman. Filter: materialItemId, status, search (Lot No.), dateFrom, dateTo. */
  @Get()
  findAll(@Query() query: ListStickerQueryDto) {
    return this.service.findPage(query);
  }

  /**
   * GET /bundles - Daftar stiker dikelompokkan per cetakan (satu winder roll), berhalaman per kelompok.
   * Filter sama dengan GET /. Cetak ulang dan void tetap per stiker lewat /:id/reprint dan /:id/void.
   */
  @Get('bundles')
  findBundles(@Query() query: ListStickerQueryDto) {
    return this.service.findBundles(query);
  }

  /**
   * GET /winder-status?materialItemId=&machineId=&lotBatch=&winderNo= - Berapa stiker yang sudah tercetak
   * pada winder roll itu hari ini (lastWidth); form cetak memakainya untuk petunjuk lanjutan width.
   */
  @Get('winder-status')
  winderStatus(@Query() query: WinderStatusQueryDto) {
    return this.service.winderStatus(query);
  }

  /** GET /pics - Daftar PIC (id, fullname, username) untuk select search di form cetak. */
  @Get('pics')
  findPics() {
    return this.service.findPics();
  }

  /** GET /scan?code=<Material Code> <Lot No.> - Cari stiker dari hasil scan barcode/QR. */
  @Get('scan')
  findByScan(@Query('code') code: string) {
    return this.service.findByScan(code);
  }

  /**
   * GET /lot/:lotNo?materialCode= - Cari stiker berdasarkan Lot No.
   * Lot No. hanya unik per Material Code, jadi sertakan materialCode agar hasilnya pasti satu.
   */
  @Get('lot/:lotNo')
  findByLotNo(
    @Param('lotNo') lotNo: string,
    @Query('materialCode') materialCode?: string,
  ) {
    return this.service.findByLotNo(lotNo, materialCode?.trim() || undefined);
  }

  /** GET /:id - Detail satu stiker. */
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  /** GET /:id/logs - Riwayat reprint dan void satu stiker. */
  @Get(':id/logs')
  findLogs(@Param('id', ParseIntPipe) id: number) {
    return this.service.findLogs(id);
  }

  // --- Reprint & void ---

  /**
   * POST /reprint - Cetak ulang BANYAK stiker sekaligus ({ ids, reason }): satu kelompok winder roll atau
   * pilihan checkbox. Lot No. tetap; ditolak seluruhnya bila ada stiker yang void atau tidak ditemukan.
   */
  @Post('reprint')
  reprintMany(@Body() dto: ReprintStickersDto, @CurrentUser() user: AuthUser) {
    return this.service.reprintMany(dto.ids, dto.reason, actorOf(user));
  }

  /** POST /:id/reprint - Cetak ulang dengan Lot No. yang sama; alasan wajib. */
  @Post(':id/reprint')
  reprint(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: StickerReasonDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.reprint(id, dto.reason, actorOf(user));
  }

  /** POST /:id/void - Batalkan stiker; alasan wajib, Lot No. tidak dihapus. */
  @Post(':id/void')
  void(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: StickerReasonDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.void(id, dto.reason, actorOf(user));
  }
}
