import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import {
  DEFAULT_PAGE_SIZE,
  toPaginated,
} from 'src/common/pagination/pagination';
import { MaterialItem } from '../material-item/entities/material-item.entity';
import { User } from '../user/entities/user.entity';
import { UserRole } from '../user/entities/user-role.enum';
import { LotCounter } from './entities/lot-counter.entity';
import { Sticker } from './entities/sticker.entity';
import { StickerLog } from './entities/sticker-log.entity';
import { StickerAction, StickerStatus } from './entities/sticker-status.enum';
import { CreateStickerBatchDto } from './dto/create-sticker-batch.dto';
import { ListStickerQueryDto } from './dto/list-sticker-query.dto';
import {
  DEFAULT_LINE_CODE,
  LABEL_TZ_OFFSET,
  MAX_LOT_SEQ,
  formatLotNo,
  toDateKey,
} from './lot-number.util';

@Injectable()
export class StickerService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Sticker)
    private readonly stickerRepo: Repository<Sticker>,
    @InjectRepository(StickerLog)
    private readonly logRepo: Repository<StickerLog>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  /* ==========================================================================
   * CETAK BATCH
   * ========================================================================== */

  /**
   * Buat n stiker sekaligus (n = jumlah elemen items) dalam SATU transaksi:
   * validasi material item dan PIC, ambil n Lot No. berurutan, lalu simpan.
   * Jika ada yang gagal, semuanya dibatalkan, termasuk penghitung lot (tidak ada nomor bolong).
   */
  createBatch(dto: CreateStickerBatchDto): Promise<Sticker[]> {
    const lineCode = dto.lineCode ?? DEFAULT_LINE_CODE;

    return this.dataSource.transaction(async (manager) => {
      const item = await manager.findOne(MaterialItem, {
        where: { id: dto.materialItemId },
      });
      if (!item) {
        throw new NotFoundException(
          `Material item #${dto.materialItemId} tidak ditemukan`,
        );
      }
      if (!item.isActive) {
        throw new BadRequestException(
          `Material item ${item.materialCode} sudah dinonaktifkan`,
        );
      }

      const pic = await manager.findOne(User, { where: { id: dto.picId } });
      if (!pic || pic.role !== UserRole.PIC) {
        throw new BadRequestException('PIC tidak valid');
      }

      const lotNos = await this.allocateLotNos(
        manager,
        lineCode,
        dto.items.length,
      );

      const stickers = dto.items.map((entry, i) =>
        manager.create(Sticker, {
          lotNo: lotNos[i],
          lineCode,
          materialItemId: item.id,
          // snapshot material item
          materialCode: item.materialCode,
          productName: item.productName,
          spec: item.spec,
          weight: item.weight,
          length: item.length,
          unit: item.unit,
          manufacturer: item.manufacturer,
          // snapshot PIC
          picId: pic.id,
          picName: pic.fullname,
          // isian operator (null = tidak diisi)
          hole: entry.hole ?? null,
          addition: entry.addition ?? null,
        }),
      );

      return manager.save(stickers);
    });
  }

  /**
   * Ambil `count` nomor urut berikutnya untuk (tanggal hari ini, lini) dan kembalikan Lot No.-nya.
   * Baris penghitung dikunci selama transaksi, jadi dua permintaan bersamaan tidak akan mendapat nomor sama.
   */
  private async allocateLotNos(
    manager: EntityManager,
    lineCode: string,
    count: number,
  ): Promise<string[]> {
    const dateKey = toDateKey();

    // Pastikan baris penghitung ada (aman bila dua transaksi pertama datang bersamaan)
    await manager
      .createQueryBuilder()
      .insert()
      .into(LotCounter)
      .values({ dateKey, lineCode, lastSeq: 0 })
      .orIgnore()
      .execute();

    const counter = await manager.findOneOrFail(LotCounter, {
      where: { dateKey, lineCode },
      lock: { mode: 'pessimistic_write' },
    });

    const start = counter.lastSeq + 1;
    const end = counter.lastSeq + count;
    if (end > MAX_LOT_SEQ) {
      throw new BadRequestException(
        `Batas nomor lot harian lini ${lineCode} tercapai (maks ${MAX_LOT_SEQ})`,
      );
    }

    counter.lastSeq = end;
    await manager.save(counter);

    return Array.from({ length: count }, (_, i) =>
      formatLotNo(dateKey, lineCode, start + i),
    );
  }

  /* ==========================================================================
   * DAFTAR & PENCARIAN
   * ========================================================================== */

  /**
   * Daftar user ber-role PIC untuk pilihan PIC di form cetak. Hanya id, nama, dan username
   * (tanpa email/password) agar aman dibuka untuk operator, yang tidak punya akses ke /user.
   */
  findPics() {
    return this.userRepo.find({
      where: { role: UserRole.PIC },
      select: { id: true, fullname: true, username: true },
      order: { fullname: 'ASC' },
    });
  }

  /** Daftar stiker berhalaman (terbaru dulu) dengan filter material item, status, Lot No., dan rentang tanggal. */
  async findPage(query: ListStickerQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? DEFAULT_PAGE_SIZE;

    const qb = this.stickerRepo.createQueryBuilder('s');

    if (query.materialItemId) {
      qb.andWhere('s.materialItemId = :mid', { mid: query.materialItemId });
    }
    if (query.status) {
      qb.andWhere('s.status = :status', { status: query.status });
    }
    if (query.search?.trim()) {
      qb.andWhere('LOWER(s.lotNo) LIKE :q', {
        q: `%${query.search.trim().toLowerCase()}%`,
      });
    }
    if (query.dateFrom) {
      qb.andWhere('s.createdAt >= :from', {
        from: new Date(`${query.dateFrom}T00:00:00${LABEL_TZ_OFFSET}`),
      });
    }
    if (query.dateTo) {
      qb.andWhere('s.createdAt <= :to', {
        to: new Date(`${query.dateTo}T23:59:59.999${LABEL_TZ_OFFSET}`),
      });
    }

    const [data, total] = await qb
      .orderBy('s.createdAt', 'DESC')
      .addOrderBy('s.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return toPaginated(data, total, page, limit);
  }

  /** Satu stiker berdasarkan id; 404 bila tidak ada. */
  async findOne(id: number) {
    const sticker = await this.stickerRepo.findOne({ where: { id } });
    if (!sticker) throw new NotFoundException(`Stiker #${id} tidak ditemukan`);
    return sticker;
  }

  /** Satu stiker berdasarkan Lot No.; 404 bila tidak ada. */
  async findByLotNo(lotNo: string) {
    const sticker = await this.stickerRepo.findOne({ where: { lotNo } });
    if (!sticker) {
      throw new NotFoundException(`Lot No. ${lotNo} tidak ditemukan`);
    }
    return sticker;
  }

  /**
   * Cari stiker dari hasil scan. Isi barcode/QR berformat "<Material Code> <Lot No.>";
   * jika hanya satu token, dianggap Lot No. Bila Material Code ikut terbaca, harus cocok dengan stikernya.
   */
  async findByScan(raw: string) {
    const tokens = (raw ?? '').trim().split(/\s+/).filter(Boolean);
    const lotNo = tokens[tokens.length - 1];
    if (!lotNo || tokens.length > 2) {
      throw new BadRequestException(
        'Format hasil scan tidak dikenali. Gunakan "<Material Code> <Lot No.>"',
      );
    }

    const materialCode = tokens.length === 2 ? tokens[0] : undefined;

    const sticker = await this.findByLotNo(lotNo);
    if (materialCode && sticker.materialCode !== materialCode) {
      throw new BadRequestException(
        'Material Code pada hasil scan tidak cocok dengan Lot No. tersebut',
      );
    }
    return sticker;
  }

  /** Riwayat reprint dan void satu stiker, terbaru dulu. */
  async findLogs(id: number) {
    await this.findOne(id);
    return this.logRepo.find({
      where: { stickerId: id },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
  }

  /* ==========================================================================
   * REPRINT & VOID
   * ========================================================================== */

  /**
   * Cetak ulang stiker dengan Lot No. yang SAMA (nomor tidak berubah).
   * Hanya menambah penghitung cetak dan mencatat log; stiker void tidak bisa dicetak ulang.
   */
  reprint(id: number, reason: string, actor: string | null) {
    return this.dataSource.transaction(async (manager) => {
      const sticker = await this.lockSticker(manager, id);
      if (sticker.status === StickerStatus.VOID) {
        throw new ConflictException(
          `Stiker ${sticker.lotNo} sudah void dan tidak bisa dicetak ulang`,
        );
      }

      sticker.printCount += 1;
      sticker.lastPrintedAt = new Date();
      await manager.save(sticker);
      await this.writeLog(manager, sticker, StickerAction.REPRINT, reason, actor);
      return sticker;
    });
  }

  /** Batalkan stiker (mis. salah cetak). Lot No. tidak dihapus agar penomoran tetap bisa diaudit. */
  void(id: number, reason: string, actor: string | null) {
    return this.dataSource.transaction(async (manager) => {
      const sticker = await this.lockSticker(manager, id);
      if (sticker.status === StickerStatus.VOID) {
        throw new ConflictException(`Stiker ${sticker.lotNo} sudah void`);
      }

      sticker.status = StickerStatus.VOID;
      sticker.voidReason = reason;
      sticker.voidedAt = new Date();
      await manager.save(sticker);
      await this.writeLog(manager, sticker, StickerAction.VOID, reason, actor);
      return sticker;
    });
  }

  /* ==========================================================================
   * HELPER
   * ========================================================================== */

  /** Ambil stiker dengan kunci tulis agar reprint/void bersamaan tidak saling menimpa. */
  private async lockSticker(manager: EntityManager, id: number) {
    const sticker = await manager.findOne(Sticker, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!sticker) throw new NotFoundException(`Stiker #${id} tidak ditemukan`);
    return sticker;
  }

  private writeLog(
    manager: EntityManager,
    sticker: Sticker,
    action: StickerAction,
    reason: string,
    actor: string | null,
  ) {
    return manager.save(
      manager.create(StickerLog, {
        stickerId: sticker.id,
        lotNo: sticker.lotNo,
        action,
        reason,
        actor,
      }),
    );
  }
}
