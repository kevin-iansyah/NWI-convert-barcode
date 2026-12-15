import {
  ConflictException,
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import {
  DEFAULT_PAGE_SIZE,
  toPaginated,
} from 'src/common/pagination/pagination';
import { MaterialItem } from '../material-item/entities/material-item.entity';
import { Sticker } from '../sticker/entities/sticker.entity';
import {
  StickerStatus,
  StickerStock,
} from '../sticker/entities/sticker-status.enum';
import { LABEL_TZ_OFFSET } from '../sticker/lot-number.util';
import { Bale } from './entities/bale.entity';
import { WarehouseReceipt } from './entities/warehouse-receipt.entity';
import { BaleStatus } from './warehouse.enums';
import { AvailableRollsQueryDto } from './dto/available-rolls-query.dto';
import { CreateReceiptDto } from './dto/create-receipt.dto';
import { ListReceiptQueryDto } from './dto/list-receipt-query.dto';

/** Satu roll yang bisa dicentang pada form penerimaan. */
export interface AvailableRoll {
  id: number;
  lotNo: string;
  widthNo: number | null;
  hole: number | null;
  addition: number | null;
}

/** Satu winder roll beserta ringkasan posisi roll-rollnya. */
export interface AvailableWinder {
  /** Lot No. tanpa slitter dan width, mis. 216112-22010. */
  winderKey: string;
  /** Roll yang belum masuk gudang (bisa dicentang), urut Lot No. */
  rolls: AvailableRoll[];
  inStockCount: number;
  shippedCount: number;
  /** Waktu cetak terakhir pada winder ini. */
  printedAt: Date;
}

/** Jumlah maksimum winder roll yang ditampilkan per pencarian. */
const MAX_WINDERS = 15;

/** Lot No. tanpa 3 digit terakhir (slitter + width) = penanda satu winder roll. */
const winderKeyOf = (lotNo: string) => {
  const i = lotNo.lastIndexOf('-');
  return i > 0 ? lotNo.slice(0, i) : lotNo;
};

/** Escape karakter khusus LIKE agar pencarian dibaca apa adanya. */
const escapeLike = (v: string) => v.replace(/[\\%_]/g, '\\$&');

@Injectable()
export class WarehouseService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(WarehouseReceipt)
    private readonly receiptRepo: Repository<WarehouseReceipt>,
    @InjectRepository(Bale)
    private readonly baleRepo: Repository<Bale>,
    @InjectRepository(Sticker)
    private readonly stickerRepo: Repository<Sticker>,
    @InjectRepository(MaterialItem)
    private readonly itemRepo: Repository<MaterialItem>,
  ) {}

  /* ==========================================================================
   * ROLL YANG TERSEDIA (UNTUK DICENTANG)
   * ========================================================================== */

  /**
   * Cari winder roll yang masih punya roll tercetak tetapi belum masuk gudang. Mencari satu Lot No.
   * (sebagian atau utuh) mengembalikan SELURUH roll belum-masuk dari winder yang sama, jadi penerima
   * tinggal mencentang. Tanpa kata kunci: winder terbaru. Stiker void tidak pernah ikut.
   */
  async findAvailable(query: AvailableRollsQueryDto) {
    const item = await this.itemRepo.findOne({
      where: { id: query.materialItemId },
    });
    if (!item) {
      throw new NotFoundException(
        `Material item #${query.materialItemId} tidak ditemukan`,
      );
    }

    // 1) Cari roll yang cocok untuk menentukan winder mana yang dimaksud
    const search = query.search?.trim() ?? '';
    const seedQb = this.stickerRepo
      .createQueryBuilder('s')
      .where('s.materialCode = :mc', { mc: item.materialCode })
      .andWhere('s.status = :st', { st: StickerStatus.PRINTED })
      .andWhere('s.stockStatus = :stock', { stock: StickerStock.PENDING });
    if (search) {
      seedQb.andWhere('s.lotNo LIKE :q', { q: `%${escapeLike(search)}%` });
    }
    const seeds = await seedQb
      .orderBy('s.id', 'DESC')
      .take(search ? 500 : 300)
      .getMany();

    const allKeys = [...new Set(seeds.map((s) => winderKeyOf(s.lotNo)))];
    const keys = allKeys.slice(0, MAX_WINDERS);
    if (keys.length === 0) return { winders: [], truncated: false };

    // 2) Ambil semua stiker winder tersebut untuk ringkasan (di gudang, dikirim) dan daftar yang belum masuk
    const qb = this.stickerRepo
      .createQueryBuilder('s')
      .where('s.materialCode = :mc', { mc: item.materialCode })
      .andWhere('s.status = :st', { st: StickerStatus.PRINTED });
    const likes = keys.map((_, i) => `s.lotNo LIKE :k${i}`).join(' OR ');
    const params: Record<string, string> = {};
    keys.forEach((k, i) => (params[`k${i}`] = `${escapeLike(k)}-%`));
    const stickers = await qb.andWhere(`(${likes})`, params).getMany();

    const winders: AvailableWinder[] = keys.map((key) => {
      const mine = stickers.filter((s) => winderKeyOf(s.lotNo) === key);
      const pending = mine
        .filter((s) => s.stockStatus === StickerStock.PENDING)
        .sort((a, b) => a.lotNo.localeCompare(b.lotNo));
      return {
        winderKey: key,
        rolls: pending.map((s) => ({
          id: s.id,
          lotNo: s.lotNo,
          widthNo: s.widthNo,
          hole: s.hole,
          addition: s.addition,
        })),
        inStockCount: mine.filter(
          (s) => s.stockStatus === StickerStock.IN_STOCK,
        ).length,
        shippedCount: mine.filter((s) => s.stockStatus === StickerStock.SHIPPED)
          .length,
        printedAt: mine.reduce(
          (latest, s) => (s.createdAt > latest ? s.createdAt : latest),
          mine[0]?.createdAt ?? new Date(0),
        ),
      };
    });

    return { winders, truncated: allKeys.length > MAX_WINDERS };
  }

  /* ==========================================================================
   * TERIMA BARANG
   * ========================================================================== */

  /**
   * Catat satu penerimaan gudang: satu material, satu atau banyak bal (daftar Lot No. per bal), dalam
   * SATU transaksi. Tiap roll harus ada, milik material ini, tidak void, dan belum masuk bal lain.
   * Jumlah roll per bal dicek terhadap setting material (roll per bal ± toleransi); di luar rentang
   * ditolak kecuali bal itu ditandai `confirmed` oleh penerima.
   */
  async createReceipt(dto: CreateReceiptDto, actor: string | null) {
    const receiptId = await this.dataSource.transaction(async (manager) => {
      const item = await manager.findOne(MaterialItem, {
        where: { id: dto.materialItemId },
      });
      if (!item) {
        throw new NotFoundException(
          `Material item #${dto.materialItemId} tidak ditemukan`,
        );
      }

      const allLots = dto.bales.flatMap((b) => b.lotNos);
      const dupes = [
        ...new Set(allLots.filter((l, i) => allLots.indexOf(l) !== i)),
      ];
      if (dupes.length > 0) {
        throw new BadRequestException(
          `Lot No. dimasukkan lebih dari sekali: ${dupes.slice(0, 10).join(', ')}`,
        );
      }

      const stickers = await manager.find(Sticker, {
        where: { materialCode: item.materialCode, lotNo: In(allLots) },
        lock: { mode: 'pessimistic_write' },
      });
      const byLot = new Map(stickers.map((s) => [s.lotNo, s]));

      const problems: string[] = [];
      for (const lotNo of allLots) {
        const s = byLot.get(lotNo);
        if (!s) problems.push(`${lotNo} tidak ditemukan`);
        else if (s.status === StickerStatus.VOID)
          problems.push(`${lotNo} sudah void`);
        else if (s.stockStatus !== StickerStock.PENDING) {
          problems.push(`${lotNo} sudah masuk gudang`);
        }
      }
      if (problems.length > 0) {
        throw new BadRequestException(
          `Ada roll yang tidak bisa diterima: ${problems.slice(0, 10).join('; ')}`,
        );
      }

      // Jumlah roll per bal vs setting material
      const target = item.rollsPerBale;
      const tolerance = item.rollsPerBaleTolerance ?? 0;
      const min = target == null ? null : Math.max(1, target - tolerance);
      const max = target == null ? null : target + tolerance;
      const outOfRange = dto.bales.map(
        (b) =>
          min != null &&
          max != null &&
          (b.lotNos.length < min || b.lotNos.length > max),
      );
      dto.bales.forEach((b, i) => {
        if (outOfRange[i] && !b.confirmed) {
          throw new BadRequestException(
            `Bal ${i + 1} berisi ${b.lotNos.length} roll, seharusnya ${min}-${max}. Konfirmasi bila sesuai kondisi fisik.`,
          );
        }
      });

      const receipt = await manager.save(
        manager.create(WarehouseReceipt, {
          materialItemId: item.id,
          materialCode: item.materialCode,
          productName: item.productName,
          receivedBy: actor,
          note: dto.note || null,
        }),
      );
      receipt.receiptNo = `GR${String(receipt.id).padStart(5, '0')}`;
      await manager.save(receipt);

      for (const [i, b] of dto.bales.entries()) {
        const bale = await manager.save(
          manager.create(Bale, {
            receiptId: receipt.id,
            baleNo: i + 1,
            materialItemId: item.id,
            materialCode: item.materialCode,
            rollCount: b.lotNos.length,
            lotNos: b.lotNos,
            outOfRange: outOfRange[i] ?? false,
            status: BaleStatus.IN_STOCK,
          }),
        );
        bale.code = `BL${String(bale.id).padStart(6, '0')}`;
        await manager.save(bale);

        const members = b.lotNos.flatMap((l) => {
          const s = byLot.get(l);
          return s ? [s] : [];
        });
        for (const s of members) {
          s.baleId = bale.id;
          s.stockStatus = StickerStock.IN_STOCK;
        }
        await manager.save(members);
      }

      return receipt.id;
    });

    return this.findReceipt(receiptId);
  }

  /* ==========================================================================
   * DAFTAR & DETAIL PENERIMAAN
   * ========================================================================== */

  /** Daftar penerimaan berhalaman (terbaru dulu) dengan jumlah bal dan roll aktif per penerimaan. */
  async findReceipts(query: ListReceiptQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? DEFAULT_PAGE_SIZE;

    const qb = this.receiptRepo.createQueryBuilder('r');
    if (query.materialItemId) {
      qb.andWhere('r.materialItemId = :mid', { mid: query.materialItemId });
    }
    if (query.search?.trim()) {
      qb.andWhere(
        '(LOWER(r.receiptNo) LIKE :q OR LOWER(r.materialCode) LIKE :q OR LOWER(r.productName) LIKE :q)',
        { q: `%${escapeLike(query.search.trim().toLowerCase())}%` },
      );
    }
    if (query.dateFrom) {
      qb.andWhere('r.createdAt >= :from', {
        from: new Date(`${query.dateFrom}T00:00:00${LABEL_TZ_OFFSET}`),
      });
    }
    if (query.dateTo) {
      qb.andWhere('r.createdAt <= :to', {
        to: new Date(`${query.dateTo}T23:59:59.999${LABEL_TZ_OFFSET}`),
      });
    }

    const [data, total] = await qb
      .orderBy('r.createdAt', 'DESC')
      .addOrderBy('r.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    const bales = data.length
      ? await this.baleRepo.find({
          where: { receiptId: In(data.map((r) => r.id)) },
        })
      : [];

    return toPaginated(
      data.map((r) =>
        this.withSummary(
          r,
          bales.filter((b) => b.receiptId === r.id),
        ),
      ),
      total,
      page,
      limit,
    );
  }

  /** Satu penerimaan beserta semua bal-nya (urut nomor bal); 404 bila tidak ada. */
  async findReceipt(id: number) {
    const receipt = await this.receiptRepo.findOne({ where: { id } });
    if (!receipt) {
      throw new NotFoundException(`Penerimaan #${id} tidak ditemukan`);
    }
    const bales = await this.baleRepo.find({
      where: { receiptId: id },
      order: { baleNo: 'ASC' },
    });
    return { ...this.withSummary(receipt, bales), bales };
  }

  /** Tambahkan jumlah bal dan roll aktif (bal yang dibatalkan tidak dihitung). */
  private withSummary(receipt: WarehouseReceipt, bales: Bale[]) {
    const active = bales.filter((b) => b.status !== BaleStatus.CANCELLED);
    return {
      ...receipt,
      baleCount: active.length,
      rollCount: active.reduce((sum, b) => sum + b.rollCount, 0),
      cancelledBaleCount: bales.length - active.length,
    };
  }

  /* ==========================================================================
   * BATALKAN BAL
   * ========================================================================== */

  /**
   * Batalkan satu bal yang masih di gudang (koreksi salah input). Roll-rollnya kembali menjadi
   * "belum masuk gudang" dan bal tetap tercatat (status CANCELLED, alasan, pelaku) untuk audit.
   * Bal yang sudah dikirim tidak bisa dibatalkan.
   */
  cancelBale(id: number, reason: string, actor: string | null) {
    return this.dataSource.transaction(async (manager) => {
      const bale = await manager.findOne(Bale, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!bale) throw new NotFoundException(`Bal #${id} tidak ditemukan`);
      if (bale.status === BaleStatus.CANCELLED) {
        throw new ConflictException(`Bal ${bale.code} sudah dibatalkan`);
      }
      if (bale.status === BaleStatus.SHIPPED) {
        throw new ConflictException(
          `Bal ${bale.code} sudah dikirim dan tidak bisa dibatalkan`,
        );
      }
      if (bale.packingListId !== null) {
        throw new ConflictException(
          `Bal ${bale.code} sedang dipakai packing list. Keluarkan dulu dari packing list`,
        );
      }

      await manager.update(
        Sticker,
        { baleId: bale.id },
        { baleId: null, stockStatus: StickerStock.PENDING },
      );

      bale.status = BaleStatus.CANCELLED;
      bale.cancelReason = reason;
      bale.cancelledAt = new Date();
      bale.cancelledBy = actor;
      return manager.save(bale);
    });
  }
}
