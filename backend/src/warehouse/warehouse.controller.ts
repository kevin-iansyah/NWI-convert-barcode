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
import { WarehouseService } from './warehouse.service';
import { AvailableRollsQueryDto } from './dto/available-rolls-query.dto';
import { CancelBaleDto } from './dto/cancel-bale.dto';
import { CreateReceiptDto } from './dto/create-receipt.dto';
import { ListReceiptQueryDto } from './dto/list-receipt-query.dto';

/** Role yang boleh menerima barang di gudang. Tambahkan role gudang di sini bila nanti dibuat. */
const WAREHOUSE_ROLES = [
  UserRole.SUPER_ADMIN,
  UserRole.ADMIN,
  UserRole.OPERATOR,
];

/** Username pelaku untuk catatan. Sesuaikan dengan field yang ada di AuthUser proyek Anda. */
const actorOf = (user: AuthUser): string | null =>
  (user as { username?: string }).username ?? null;

@Controller('warehouse')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...WAREHOUSE_ROLES)
export class WarehouseController {
  constructor(private readonly service: WarehouseService) {}

  /**
   * GET /available?materialItemId=&search= - Winder roll yang masih punya roll belum masuk gudang.
   * Cari satu Lot No. (sebagian/utuh) untuk mendapat seluruh roll winder yang sama; kosong = winder terbaru.
   */
  @Get('available')
  findAvailable(@Query() query: AvailableRollsQueryDto) {
    return this.service.findAvailable(query);
  }

  /** POST /receipts - Catat penerimaan gudang: { materialItemId, note?, bales: [{ lotNos, confirmed? }] }. */
  @Post('receipts')
  createReceipt(@Body() dto: CreateReceiptDto, @CurrentUser() user: AuthUser) {
    return this.service.createReceipt(dto, actorOf(user));
  }

  /** GET /receipts - Daftar penerimaan berhalaman. Filter: materialItemId, search, dateFrom, dateTo. */
  @Get('receipts')
  findReceipts(@Query() query: ListReceiptQueryDto) {
    return this.service.findReceipts(query);
  }

  /** GET /receipts/:id - Detail penerimaan beserta bal-bal-nya. */
  @Get('receipts/:id')
  findReceipt(@Param('id', ParseIntPipe) id: number) {
    return this.service.findReceipt(id);
  }

  /** POST /bales/:id/cancel - Batalkan bal (koreksi salah input); roll kembali menjadi belum masuk gudang. */
  @Post('bales/:id/cancel')
  cancelBale(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CancelBaleDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.cancelBale(id, dto.reason, actorOf(user));
  }
}
