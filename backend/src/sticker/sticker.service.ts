import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import {
  DataSource,
  EntityManager,
  In,
  Repository,
  SelectQueryBuilder,
} from 'typeorm';
import {
  DEFAULT_PAGE_SIZE,
  toPaginated,
} from 'src/common/pagination/pagination';
import { Machine } from '../machine/entities/machine.entity';
import { MaterialItem } from '../material-item/entities/material-item.entity';
import { User } from '../user/entities/user.entity';
import { UserRole } from '../user/entities/user-role.enum';
import { LotCounter } from './entities/lot-counter.entity';
import { Sticker } from './entities/sticker.entity';
import { StickerLog } from './entities/sticker-log.entity';
import {
  StickerAction,
  StickerStatus,
  StickerStock,
} from './entities/sticker-status.enum';
import { CreateStickerBatchDto } from './dto/create-sticker-batch.dto';
import { ListStickerQueryDto } from './dto/list-sticker-query.dto';
import { WinderStatusQueryDto } from './dto/winder-status-query.dto';
import {
  LABEL_TZ_OFFSET,
  MAX_WIDTH_NO,
  buildWinderKey,
  formatLotNo,
  toDateParts,
} from './lot-number.util';

/**
 * Kunci pengelompokan bundle: batchId bila ada; stiker lama (batchId null) menjadi
 * kelompok sendiri berisi satu stiker.
 */
const BUNDLE_KEY = "COALESCE(s.batchId, CONCAT('S', s.id))";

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
   * CETAK BATCH (SATU WINDER ROLL)
   * ========================================================================== */

  /**
   * Cetak satu winder roll: buat n stiker (n = jumlah elemen items, roll kecil hasil potong) dalam SATU transaksi.
   * Validasi material item (aktif, setting No. Lot lengkap, n sesuai roll kecil per winder roll ± toleransi),
   * mesin, dan PIC; ambil n nomor width berurutan; lalu simpan.
   * Jika ada yang gagal, semuanya dibatalkan, termasuk penghitung width (tidak ada nomor bolong).
   */
  createBatch(dto: CreateStickerBatchDto): Promise<Sticker[]> {
    const count = dto.items.length;

    return this.dataSource.transaction(async (manager) => {
      const item = await manager.findOne(MaterialItem, {
        where: { id: dto.materialItemId },
        relations: { machines: true },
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

      this.assertWinderRollCount(item, count);
      const { machine, lotCode } = this.pickMachine(item, dto.machineId);

      const pic = await manager.findOne(User, { where: { id: dto.picId } });
      if (!pic || pic.role !== UserRole.PIC) {
        throw new BadRequestException('PIC tidak valid');
      }

      // Winder key = penanda satu roll besar (mesin, tanggal, lot, winder). Width lanjut selama
      // winder key (per material) sama, walau Slitter berbeda.
      const winderKey = buildWinderKey(
        {
          machineLotCode: lotCode,
          lotBatch: dto.lotBatch,
          winderNo: dto.winderNo,
        },
        toDateParts(),
      );
      const firstWidth = await this.allocateWidths(
        manager,
        item.materialCode,
        winderKey,
        count,
      );

      // Semua stiker dalam satu cetak berbagi batchId (dipakai untuk pengelompokan per winder roll)
      const batchId = randomUUID();

      const stickers = dto.items.map((entry, i) =>
        manager.create(Sticker, {
          lotNo: formatLotNo(winderKey, dto.slitterNo, firstWidth + i),
          batchId,
          // komponen Lot No.
          machineId: machine.id,
          machineCode: machine.machineCode,
          lotBatch: dto.lotBatch,
          winderNo: dto.winderNo,
          slitterNo: dto.slitterNo,
          widthNo: firstWidth + i,
          materialItemId: item.id,
          // snapshot material item
          materialCode: item.materialCode,
          productName: item.productName,
          spec: item.spec,
          weight: item.weight,
          length: item.length,
          unit: item.unit,
          manufacturer: item.manufacturer,
          paperColor: item.paperColor,
          paperColorName: item.paperColorName,
          paperSymbol: item.paperSymbol,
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
   * Ambil `count` nomor width berikutnya untuk (Material Code, winder key) dan kembalikan nomor pertamanya.
   * Baris penghitung dikunci selama transaksi, jadi dua permintaan bersamaan tidak akan mendapat nomor sama.
   * Saat baris penghitung belum ada, nilai awalnya diambil dari width terbesar pada stiker yang sudah
   * tercetak untuk winder key yang sama (aman bila penghitung hilang atau aturan kuncinya berubah).
   */
  private async allocateWidths(
    manager: EntityManager,
    materialCode: string,
    winderKey: string,
    count: number,
  ): Promise<number> {
    const where = { materialCode, lotKey: winderKey };

    if (!(await manager.findOne(LotCounter, { where }))) {
      // Pastikan baris penghitung ada (aman bila dua transaksi pertama datang bersamaan)
      await manager
        .createQueryBuilder()
        .insert()
        .into(LotCounter)
        .values({
          ...where,
          lastWidth: await this.maxPrintedWidth(
            manager,
            materialCode,
            winderKey,
          ),
        })
        .orIgnore()
        .execute();
    }

    const counter = await manager.findOneOrFail(LotCounter, {
      where,
      lock: { mode: 'pessimistic_write' },
    });

    const start = counter.lastWidth + 1;
    const end = counter.lastWidth + count;
    if (end > MAX_WIDTH_NO) {
      throw new BadRequestException(
        `Nomor width untuk roll besar ${winderKey} hampir habis (terakhir terpakai ${counter.lastWidth}, maks ${MAX_WIDTH_NO}). ` +
          'Periksa nomor Winder.',
      );
    }

    counter.lastWidth = end;
    await manager.save(counter);
    return start;
  }

  /** Width terbesar pada stiker yang sudah tercetak untuk (Material Code, winder key); 0 bila belum ada. */
  private async maxPrintedWidth(
    manager: EntityManager,
    materialCode: string,
    winderKey: string,
  ): Promise<number> {
    const row = await manager
      .createQueryBuilder(Sticker, 's')
      .select('MAX(s.widthNo)', 'maxWidth')
      .where('s.materialCode = :materialCode', { materialCode })
      .andWhere('s.lotNo LIKE :prefix', { prefix: `${winderKey}-%` })
      .getRawOne<{ maxWidth: string | null }>();
    return Number(row?.maxWidth ?? 0);
  }

  /**
   * Status satu winder roll (hari ini): berapa stiker yang sudah tercetak (= nomor width terakhir).
   * Dipakai form cetak untuk memberi petunjuk "winder ini sudah punya N stiker, lanjut dari width N+1".
   */
  async winderStatus(query: WinderStatusQueryDto) {
    const item = await this.stickerRepo.manager.findOne(MaterialItem, {
      where: { id: query.materialItemId },
      relations: { machines: true },
    });
    if (!item) {
      throw new NotFoundException(
        `Material item #${query.materialItemId} tidak ditemukan`,
      );
    }

    const { lotCode } = this.pickMachine(item, query.machineId);
    const winderKey = buildWinderKey(
      {
        machineLotCode: lotCode,
        lotBatch: query.lotBatch,
        winderNo: query.winderNo,
      },
      toDateParts(),
    );

    const counter = await this.stickerRepo.manager.findOne(LotCounter, {
      where: { materialCode: item.materialCode, lotKey: winderKey },
    });
    const lastWidth = counter
      ? counter.lastWidth
      : await this.maxPrintedWidth(
          this.stickerRepo.manager,
          item.materialCode,
          winderKey,
        );
    return { winderKey, lastWidth };
  }

  /** Pastikan setting No. Lot material lengkap dan jumlah stiker sesuai roll kecil per winder roll ± toleransi. */
  private assertWinderRollCount(item: MaterialItem, count: number) {
    const rolls = item.rollsPerWinder;
    if (rolls == null || !item.machines?.length) {
      throw new BadRequestException(
        `Setting No. Lot material ${item.materialCode} belum lengkap (mesin dan jumlah roll kecil per winder roll). Lengkapi di Master Material Item`,
      );
    }

    const tolerance = item.rollsPerWinderTolerance ?? 0;
    const min = rolls - tolerance;
    const max = rolls + tolerance;
    if (count < min || count > max) {
      throw new BadRequestException(
        tolerance > 0
          ? `Jumlah roll kecil per winder roll ${item.materialCode} harus ${min}-${max} (setting ${rolls} ± ${tolerance}), diterima ${count}`
          : `Jumlah roll kecil per winder roll ${item.materialCode} harus tepat ${rolls}, diterima ${count}`,
      );
    }
  }

  /**
   * Tentukan mesin untuk Lot No. ①. Bila machineId kosong, hanya diterima kalau material
   * punya satu mesin. Mesin harus termasuk setting material, aktif, dan punya Kode Lot.
   */
  private pickMachine(
    item: MaterialItem,
    machineId?: number,
  ): { machine: Machine; lotCode: string } {
    const machines = item.machines ?? [];
    if (machineId === undefined && machines.length !== 1) {
      throw new BadRequestException(
        `Material ${item.materialCode} punya lebih dari satu mesin, pilih mesin yang dipakai`,
      );
    }

    const machine =
      machineId === undefined
        ? machines[0]
        : machines.find((m) => m.id === machineId);
    if (!machine) {
      throw new BadRequestException(
        `Mesin tidak termasuk dalam setting material ${item.materialCode}`,
      );
    }
    if (!machine.isActive) {
      throw new BadRequestException(
        `Mesin ${machine.machineCode} sudah dinonaktifkan`,
      );
    }

    const lotCode = machine.lotCode;
    if (!lotCode) {
      throw new BadRequestException(
        `Kode lot mesin ${machine.machineCode} belum diisi. Lengkapi di Master Mesin`,
      );
    }
    return { machine, lotCode };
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

    const qb = this.applyListFilters(
      this.stickerRepo.createQueryBuilder('s'),
      query,
    );

    const [data, total] = await qb
      .orderBy('s.createdAt', 'DESC')
      .addOrderBy('s.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return toPaginated(data, total, page, limit);
  }

  /** Terapkan filter daftar (material item, status, Lot No., rentang tanggal) ke query stiker. */
  private applyListFilters(
    qb: SelectQueryBuilder<Sticker>,
    query: ListStickerQueryDto,
  ) {
    if (query.materialItemId) {
      qb.andWhere('s.materialItemId = :mid', { mid: query.materialItemId });
    }
    if (query.status) {
      qb.andWhere('s.status = :status', { status: query.status });
    }
    if (query.stockStatus) {
      qb.andWhere('s.stockStatus = :stock', { stock: query.stockStatus });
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
    return qb;
  }

  /**
   * Daftar stiker dikelompokkan per bundle (per sekali cetak), terbaru dulu, dipaginasi PER BUNDLE
   * agar satu bundle tidak terpotong di tengah halaman. Filter yang sama dengan findPage: sebuah bundle
   * tampil bila minimal satu stikernya cocok, dan seluruh stikernya ikut ditampilkan.
   * Stiker lama (tanpa batchId) tampil sebagai bundle berisi satu stiker.
   */
  async findBundles(query: ListStickerQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? DEFAULT_PAGE_SIZE;

    const groups = await this.applyListFilters(
      this.stickerRepo.createQueryBuilder('s'),
      query,
    )
      .select(BUNDLE_KEY, 'bundleKey')
      .addSelect('MAX(s.createdAt)', 'lastAt')
      .addSelect('MAX(s.id)', 'lastId')
      .groupBy(BUNDLE_KEY)
      .orderBy('lastAt', 'DESC')
      .addOrderBy('lastId', 'DESC')
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany<{ bundleKey: string }>();

    const totalRow = await this.applyListFilters(
      this.stickerRepo.createQueryBuilder('s'),
      query,
    )
      .select(`COUNT(DISTINCT ${BUNDLE_KEY})`, 'total')
      .getRawOne<{ total: string }>();
    const total = Number(totalRow?.total ?? 0);

    const keys = groups.map((g) => String(g.bundleKey));
    const stickers = keys.length
      ? await this.stickerRepo
          .createQueryBuilder('s')
          .where(`${BUNDLE_KEY} IN (:...keys)`, { keys })
          .orderBy('s.id', 'ASC')
          .getMany()
      : [];

    const byKey = new Map<string, Sticker[]>();
    for (const s of stickers) {
      const key = s.batchId ?? `S${s.id}`;
      const list = byKey.get(key);
      if (list) list.push(s);
      else byKey.set(key, [s]);
    }

    const data = keys.flatMap((key) => {
      const list = byKey.get(key);
      const first = list?.[0];
      if (!list || !first) return [];
      return [
        {
          key,
          batchId: first.batchId,
          createdAt: first.createdAt,
          picName: first.picName,
          machineCode: first.machineCode,
          lotBatch: first.lotBatch,
          winderNo: first.winderNo,
          slitterNo: first.slitterNo,
          count: list.length,
          voidCount: list.filter((s) => s.status === StickerStatus.VOID).length,
          stickers: list,
        },
      ];
    });

    return toPaginated(data, total, page, limit);
  }

  /** Satu stiker berdasarkan id; 404 bila tidak ada. */
  async findOne(id: number) {
    const sticker = await this.stickerRepo.findOne({ where: { id } });
    if (!sticker) throw new NotFoundException(`Stiker #${id} tidak ditemukan`);
    return sticker;
  }

  /**
   * Satu stiker berdasarkan Lot No. Lot No. hanya unik per Material Code, jadi sertakan
   * materialCode bila ada. Tanpa materialCode: 404 bila tidak ada, 409 bila dipakai lebih dari satu material.
   */
  async findByLotNo(lotNo: string, materialCode?: string) {
    const matches = await this.stickerRepo.find({
      where: materialCode ? { lotNo, materialCode } : { lotNo },
      take: 2,
    });
    if (matches.length === 0) {
      throw new NotFoundException(
        materialCode
          ? `Lot No. ${lotNo} untuk Material Code ${materialCode} tidak ditemukan`
          : `Lot No. ${lotNo} tidak ditemukan`,
      );
    }
    if (matches.length > 1) {
      throw new ConflictException(
        `Lot No. ${lotNo} dipakai lebih dari satu material, sertakan Material Code`,
      );
    }
    return matches[0];
  }

  /**
   * Cari stiker dari hasil scan. Isi barcode/QR berformat "<Material Code> <Lot No.>";
   * jika hanya satu token, dianggap Lot No. (bisa ambigu antar material, lihat findByLotNo).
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
    return this.findByLotNo(lotNo, materialCode);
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
      await this.writeLog(
        manager,
        sticker,
        StickerAction.REPRINT,
        reason,
        actor,
      );
      return sticker;
    });
  }

  /**
   * Cetak ulang BANYAK stiker sekaligus (satu kelompok winder roll atau pilihan checkbox) dalam satu transaksi.
   * Lot No. tidak berubah; tiap stiker mendapat penghitung cetak dan log sendiri. Bila ada id yang tidak
   * ditemukan atau stiker yang sudah void, seluruh permintaan ditolak (tidak ada yang tercetak sebagian).
   * Hasil diurutkan menurut id (urutan pembuatan = urutan width).
   */
  reprintMany(ids: number[], reason: string, actor: string | null) {
    return this.dataSource.transaction(async (manager) => {
      const stickers = await manager.find(Sticker, {
        where: { id: In(ids) },
        order: { id: 'ASC' },
        lock: { mode: 'pessimistic_write' },
      });

      if (stickers.length !== ids.length) {
        const found = new Set(stickers.map((s) => s.id));
        const missing = ids.filter((id) => !found.has(id));
        throw new NotFoundException(
          `Stiker #${missing.join(', #')} tidak ditemukan`,
        );
      }

      const voided = stickers.filter((s) => s.status === StickerStatus.VOID);
      if (voided.length > 0) {
        throw new ConflictException(
          `Stiker ${voided.map((s) => s.lotNo).join(', ')} sudah void dan tidak bisa dicetak ulang`,
        );
      }

      const now = new Date();
      for (const sticker of stickers) {
        sticker.printCount += 1;
        sticker.lastPrintedAt = now;
      }
      await manager.save(stickers);
      await manager.save(
        stickers.map((sticker) =>
          manager.create(StickerLog, {
            stickerId: sticker.id,
            lotNo: sticker.lotNo,
            action: StickerAction.REPRINT,
            reason,
            actor,
          }),
        ),
      );
      return stickers;
    });
  }

  /** Batalkan stiker (mis. salah cetak). Lot No. tidak dihapus agar penomoran tetap bisa diaudit. */
  void(id: number, reason: string, actor: string | null) {
    return this.dataSource.transaction(async (manager) => {
      const sticker = await this.lockSticker(manager, id);
      if (sticker.status === StickerStatus.VOID) {
        throw new ConflictException(`Stiker ${sticker.lotNo} sudah void`);
      }
      // Roll yang sudah di gudang/dikirim tercatat di bal; bal harus dibatalkan dulu agar stok tidak tersembunyi
      if (sticker.stockStatus !== StickerStock.PENDING) {
        throw new ConflictException(
          `Stiker ${sticker.lotNo} sudah masuk gudang. Batalkan bal-nya dulu sebelum di-void`,
        );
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
