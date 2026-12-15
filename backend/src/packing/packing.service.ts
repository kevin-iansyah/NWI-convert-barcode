import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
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
import { Bale } from '../warehouse/entities/bale.entity';
import { WarehouseReceipt } from '../warehouse/entities/warehouse-receipt.entity';
import { BaleStatus } from '../warehouse/warehouse.enums';
import { PackingList } from './entities/packing-list.entity';
import { PackingStatus } from './packing.enums';
import { AddBalesDto } from './dto/add-bales.dto';
import { AvailableBalesQueryDto } from './dto/available-bales-query.dto';
import { CreatePackingListDto } from './dto/create-packing-list.dto';
import { ListPackingQueryDto } from './dto/list-packing-query.dto';
import { TraceQueryDto } from './dto/trace-query.dto';
import { UpdatePackingListDto } from './dto/update-packing-list.dto';

/** Escape karakter khusus LIKE agar pencarian dibaca apa adanya. */
const escapeLike = (v: string) => v.replace(/[\\%_]/g, '\\$&');

/** Teks kosong/spasi menjadi null; undefined berarti "tidak diubah". */
const clean = (v?: string | null): string | null | undefined => {
  if (v === undefined) return undefined;
  const t = v?.trim();
  return t ? t : null;
};

@Injectable()
export class PackingService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(PackingList)
    private readonly listRepo: Repository<PackingList>,
    @InjectRepository(Bale)
    private readonly baleRepo: Repository<Bale>,
    @InjectRepository(WarehouseReceipt)
    private readonly receiptRepo: Repository<WarehouseReceipt>,
    @InjectRepository(Sticker)
    private readonly stickerRepo: Repository<Sticker>,
    @InjectRepository(MaterialItem)
    private readonly itemRepo: Repository<MaterialItem>,
  ) {}

  /* ==========================================================================
   * BUAT & UBAH HEADER
   * ========================================================================== */

  /** Buat packing list draft (satu material). Nama produk kosong = Product Name dari master. */
  async createList(dto: CreatePackingListDto, actor: string | null) {
    const item = await this.itemRepo.findOne({
      where: { id: dto.materialItemId },
    });
    if (!item) {
      throw new NotFoundException(
        `Material item #${dto.materialItemId} tidak ditemukan`,
      );
    }

    const list = this.listRepo.create({
      status: PackingStatus.DRAFT,
      materialItemId: item.id,
      materialCode: item.materialCode,
      productName: item.productName,
      startNo: 1,
      createdBy: actor,
    });
    this.applyHeader(list, dto);

    const saved = await this.listRepo.save(list);
    saved.listNo = `PL${String(saved.id).padStart(5, '0')}`;
    await this.listRepo.save(saved);
    return this.getDetail(saved.id);
  }

  /** Ubah header (Invoice, PO, Container, tanggal, nama, nomor awal). Boleh pada draft maupun final, tidak pada yang dibatalkan. */
  async updateHeader(id: number, dto: UpdatePackingListDto) {
    const list = await this.findList(id);
    if (list.status === PackingStatus.CANCELLED) {
      throw new ConflictException(
        'Packing list yang dibatalkan tidak bisa diubah',
      );
    }
    this.applyHeader(list, dto);
    await this.listRepo.save(list);
    return this.getDetail(id);
  }

  /** Terapkan isian header: teks kosong dikosongkan, nama produk tidak boleh kosong. */
  private applyHeader(list: PackingList, dto: UpdatePackingListDto) {
    const fields = [
      'invoiceNo',
      'poNo',
      'containerNo',
      'signerLeft',
      'signerRight',
      'note',
    ] as const;
    for (const f of fields) {
      const v = clean(dto[f]);
      if (v !== undefined) list[f] = v;
    }
    const name = clean(dto.productName);
    if (name) list.productName = name;
    if (dto.deliveryDate !== undefined)
      list.deliveryDate = dto.deliveryDate || null;
    if (dto.startNo !== undefined) list.startNo = dto.startNo;
  }

  /* ==========================================================================
   * DAFTAR & DETAIL
   * ========================================================================== */

  /** Daftar packing list berhalaman (terbaru dulu) dengan jumlah bal dan roll. */
  async findLists(query: ListPackingQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? DEFAULT_PAGE_SIZE;

    const qb = this.listRepo.createQueryBuilder('p');
    if (query.status)
      qb.andWhere('p.status = :status', { status: query.status });
    if (query.materialItemId) {
      qb.andWhere('p.materialItemId = :mid', { mid: query.materialItemId });
    }
    if (query.search?.trim()) {
      qb.andWhere(
        `(LOWER(p.listNo) LIKE :q OR LOWER(p.invoiceNo) LIKE :q OR LOWER(p.poNo) LIKE :q
          OR LOWER(p.containerNo) LIKE :q OR LOWER(p.productName) LIKE :q OR LOWER(p.materialCode) LIKE :q)`,
        { q: `%${escapeLike(query.search.trim().toLowerCase())}%` },
      );
    }
    if (query.dateFrom) {
      qb.andWhere('p.deliveryDate >= :from', { from: query.dateFrom });
    }
    if (query.dateTo) {
      qb.andWhere('p.deliveryDate <= :to', { to: query.dateTo });
    }

    const [data, total] = await qb
      .orderBy('p.createdAt', 'DESC')
      .addOrderBy('p.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    const bales = data.length
      ? await this.baleRepo.find({
          where: { packingListId: In(data.map((p) => p.id)) },
        })
      : [];

    return toPaginated(
      data.map((p) => {
        const mine = bales.filter((b) => b.packingListId === p.id);
        return {
          ...p,
          baleCount: mine.length,
          rollCount: mine.reduce((sum, b) => sum + b.rollCount, 0),
        };
      }),
      total,
      page,
      limit,
    );
  }

  /**
   * Satu packing list lengkap dengan bal dan roll-nya (urut nomor bal) untuk layar dan cetak.
   * Hole dan Joint (= Addition) diambil dari data stiker; "nomor bal" dokumen = nomor awal + urutan.
   */
  async getDetail(id: number) {
    const list = await this.findList(id);
    const bales = await this.baleRepo.find({
      where: { packingListId: id },
      order: { packingPos: 'ASC', id: 'ASC' },
    });
    const stickers = bales.length
      ? await this.stickerRepo.find({
          where: {
            materialCode: list.materialCode,
            baleId: In(bales.map((b) => b.id)),
          },
        })
      : [];
    const byLot = new Map(stickers.map((s) => [s.lotNo, s]));

    return {
      ...list,
      baleCount: bales.length,
      rollCount: bales.reduce((sum, b) => sum + b.rollCount, 0),
      bales: bales.map((b, i) => ({
        id: b.id,
        code: b.code,
        docNo: list.startNo + i,
        receiptId: b.receiptId,
        rollCount: b.rollCount,
        outOfRange: b.outOfRange,
        rolls: b.lotNos.map((lotNo) => ({
          lotNo,
          hole: byLot.get(lotNo)?.hole ?? null,
          addition: byLot.get(lotNo)?.addition ?? null,
        })),
      })),
    };
  }

  private async findList(id: number) {
    const list = await this.listRepo.findOne({ where: { id } });
    if (!list)
      throw new NotFoundException(`Packing list #${id} tidak ditemukan`);
    return list;
  }

  /* ==========================================================================
   * ISI BAL (DRAFT)
   * ========================================================================== */

  /** Bal di gudang yang masih bebas untuk satu material; cari sebagian Lot No. atau kode bal. */
  async findAvailableBales(query: AvailableBalesQueryDto) {
    const qb = this.baleRepo
      .createQueryBuilder('b')
      .where('b.materialItemId = :mid', { mid: query.materialItemId })
      .andWhere('b.status = :st', { st: BaleStatus.IN_STOCK })
      .andWhere('b.packingListId IS NULL');
    if (query.search?.trim()) {
      const q = `%${escapeLike(query.search.trim())}%`;
      qb.andWhere('(b.lotNos LIKE :q OR b.code LIKE :q)', { q });
    }
    const bales = await qb.orderBy('b.id', 'DESC').take(200).getMany();
    return bales.map((b) => ({
      id: b.id,
      code: b.code,
      receiptId: b.receiptId,
      baleNo: b.baleNo,
      rollCount: b.rollCount,
      lotNos: b.lotNos,
      outOfRange: b.outOfRange,
      createdAt: b.createdAt,
    }));
  }

  /**
   * Tambah bal ke packing list draft: lewat satu Lot No. (seluruh bal yang berisi roll itu ikut)
   * dan/atau daftar id bal. Bal harus di gudang, milik material yang sama, dan belum dipakai packing list lain.
   * Bal yang sudah ada di packing list ini diabaikan.
   */
  async addBales(id: number, dto: AddBalesDto) {
    if (!dto.lotNo && !dto.baleIds?.length) {
      throw new BadRequestException(
        'Isi Lot No. atau pilih bal yang akan ditambahkan',
      );
    }

    const added = await this.dataSource.transaction(async (manager) => {
      const list = await manager.findOne(PackingList, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!list)
        throw new NotFoundException(`Packing list #${id} tidak ditemukan`);
      if (list.status !== PackingStatus.DRAFT) {
        throw new ConflictException(
          'Bal hanya bisa ditambah pada packing list draft',
        );
      }

      let baleIds = [...(dto.baleIds ?? [])];
      if (dto.lotNo)
        baleIds.push(await this.baleIdOfLot(manager, list, dto.lotNo));
      baleIds = [...new Set(baleIds)];

      const bales = await manager.find(Bale, {
        where: { id: In(baleIds) },
        lock: { mode: 'pessimistic_write' },
      });
      if (bales.length !== baleIds.length) {
        throw new NotFoundException('Ada bal yang tidak ditemukan');
      }

      const current = await manager.find(Bale, {
        where: { packingListId: id },
      });
      const maxPos = current.reduce(
        (m, b) => Math.max(m, b.packingPos ?? 0),
        0,
      );

      const toAdd: Bale[] = [];
      for (const b of bales) {
        const label = b.code ?? `#${b.id}`;
        if (b.materialItemId !== list.materialItemId) {
          throw new BadRequestException(
            `Bal ${label} bukan untuk material ${list.materialCode}`,
          );
        }
        if (b.status === BaleStatus.CANCELLED) {
          throw new BadRequestException(`Bal ${label} sudah dibatalkan`);
        }
        if (b.status === BaleStatus.SHIPPED) {
          throw new BadRequestException(`Bal ${label} sudah dikirim`);
        }
        if (b.packingListId === list.id) continue; // sudah ada di packing list ini
        if (b.packingListId !== null) {
          const other = await manager.findOne(PackingList, {
            where: { id: b.packingListId },
          });
          throw new ConflictException(
            `Bal ${label} sudah dipakai packing list ${other?.listNo ?? `#${b.packingListId}`}`,
          );
        }
        toAdd.push(b);
      }

      toAdd.forEach((b, i) => {
        b.packingListId = list.id;
        b.packingPos = maxPos + i + 1;
      });
      await manager.save(toAdd);
      return toAdd.map((b) => ({
        id: b.id,
        code: b.code,
        rollCount: b.rollCount,
      }));
    });

    return { added, detail: await this.getDetail(id) };
  }

  /** Cari bal dari satu Lot No.; error yang jelas bila roll tidak ada, void, atau belum masuk gudang. */
  private async baleIdOfLot(
    manager: EntityManager,
    list: PackingList,
    lotNo: string,
  ) {
    const sticker = await manager.findOne(Sticker, {
      where: { materialCode: list.materialCode, lotNo },
    });
    if (!sticker) {
      throw new NotFoundException(
        `Lot No. ${lotNo} tidak ditemukan untuk material ${list.materialCode}`,
      );
    }
    if (sticker.status === StickerStatus.VOID) {
      throw new BadRequestException(`Stiker ${lotNo} sudah void`);
    }
    if (sticker.baleId === null) {
      throw new BadRequestException(`Roll ${lotNo} belum masuk gudang`);
    }
    return sticker.baleId;
  }

  /** Keluarkan satu bal dari packing list draft; nomor urut bal lain dirapikan. */
  async removeBale(id: number, baleId: number) {
    await this.dataSource.transaction(async (manager) => {
      const list = await manager.findOne(PackingList, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!list)
        throw new NotFoundException(`Packing list #${id} tidak ditemukan`);
      if (list.status !== PackingStatus.DRAFT) {
        throw new ConflictException(
          'Bal hanya bisa dikeluarkan dari packing list draft',
        );
      }

      const bales = await manager.find(Bale, {
        where: { packingListId: id },
        order: { packingPos: 'ASC', id: 'ASC' },
      });
      const target = bales.find((b) => b.id === baleId);
      if (!target)
        throw new NotFoundException('Bal tidak ada di packing list ini');

      target.packingListId = null;
      target.packingPos = null;
      await manager.save(target);

      const rest = bales.filter((b) => b.id !== baleId);
      rest.forEach((b, i) => (b.packingPos = i + 1));
      await manager.save(rest);
    });
    return this.getDetail(id);
  }

  /* ==========================================================================
   * FINALISASI & PEMBATALAN
   * ========================================================================== */

  /**
   * Finalisasi: bal dan roll-nya berstatus DIKIRIM dan komposisi dikunci. Hanya untuk draft yang
   * berisi minimal satu bal yang semuanya masih di gudang.
   */
  async finalize(id: number, actor: string | null) {
    await this.dataSource.transaction(async (manager) => {
      const list = await manager.findOne(PackingList, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!list)
        throw new NotFoundException(`Packing list #${id} tidak ditemukan`);
      if (list.status !== PackingStatus.DRAFT) {
        throw new ConflictException(
          'Hanya packing list draft yang bisa difinalisasi',
        );
      }

      const bales = await manager.find(Bale, {
        where: { packingListId: id },
        lock: { mode: 'pessimistic_write' },
      });
      if (bales.length === 0) {
        throw new BadRequestException('Packing list belum berisi bal');
      }
      const bad = bales.filter((b) => b.status !== BaleStatus.IN_STOCK);
      if (bad.length > 0) {
        throw new ConflictException(
          `Bal ${bad.map((b) => b.code ?? `#${b.id}`).join(', ')} tidak lagi di gudang`,
        );
      }

      for (const b of bales) b.status = BaleStatus.SHIPPED;
      await manager.save(bales);
      await manager.update(
        Sticker,
        { baleId: In(bales.map((b) => b.id)) },
        { stockStatus: StickerStock.SHIPPED },
      );

      list.status = PackingStatus.FINAL;
      list.finalizedAt = new Date();
      list.finalizedBy = actor;
      await manager.save(list);
    });
    return this.getDetail(id);
  }

  /**
   * Batalkan packing list (draft atau final). Bal dilepas dan kembali bebas di gudang; pada yang final,
   * roll juga kembali dari Dikirim ke Di Gudang. Isi packing list disimpan sebagai snapshot untuk audit.
   */
  async cancel(id: number, reason: string, actor: string | null) {
    await this.dataSource.transaction(async (manager) => {
      const list = await manager.findOne(PackingList, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!list)
        throw new NotFoundException(`Packing list #${id} tidak ditemukan`);
      if (list.status === PackingStatus.CANCELLED) {
        throw new ConflictException('Packing list sudah dibatalkan');
      }

      const bales = await manager.find(Bale, {
        where: { packingListId: id },
        order: { packingPos: 'ASC', id: 'ASC' },
        lock: { mode: 'pessimistic_write' },
      });
      list.snapshotBales = bales.map((b) => ({
        code: b.code,
        rollCount: b.rollCount,
      }));

      if (bales.length > 0) {
        const ids = bales.map((b) => b.id);
        if (list.status === PackingStatus.FINAL) {
          await manager.update(
            Sticker,
            { baleId: In(ids), stockStatus: StickerStock.SHIPPED },
            { stockStatus: StickerStock.IN_STOCK },
          );
        }
        for (const b of bales) {
          b.packingListId = null;
          b.packingPos = null;
          if (b.status === BaleStatus.SHIPPED) b.status = BaleStatus.IN_STOCK;
        }
        await manager.save(bales);
      }

      list.status = PackingStatus.CANCELLED;
      list.cancelReason = reason;
      list.cancelledAt = new Date();
      list.cancelledBy = actor;
      await manager.save(list);
    });
    return this.getDetail(id);
  }

  /* ==========================================================================
   * PENELUSURAN LOT
   * ========================================================================== */

  /** Posisi satu Lot No.: label, gudang (bal dan penerimaan), dan packing list. 409 bila Lot No. ambigu antar material. */
  async trace(query: TraceQueryDto) {
    const stickers = await this.stickerRepo.find({
      where: query.materialCode
        ? { lotNo: query.lotNo, materialCode: query.materialCode }
        : { lotNo: query.lotNo },
      take: 2,
    });
    const [s] = stickers;
    if (!s)
      throw new NotFoundException(`Lot No. ${query.lotNo} tidak ditemukan`);
    if (stickers.length > 1) {
      throw new ConflictException(
        `Lot No. ${query.lotNo} dipakai lebih dari satu material, sertakan Material Code`,
      );
    }

    const bale = s.baleId
      ? await this.baleRepo.findOne({ where: { id: s.baleId } })
      : null;
    const receipt = bale
      ? await this.receiptRepo.findOne({ where: { id: bale.receiptId } })
      : null;
    const list = bale?.packingListId
      ? await this.listRepo.findOne({ where: { id: bale.packingListId } })
      : null;

    return {
      sticker: {
        id: s.id,
        lotNo: s.lotNo,
        materialCode: s.materialCode,
        productName: s.productName,
        status: s.status,
        stockStatus: s.stockStatus,
        machineCode: s.machineCode,
        hole: s.hole,
        addition: s.addition,
        picName: s.picName,
        printCount: s.printCount,
        voidReason: s.voidReason,
        createdAt: s.createdAt,
      },
      bale: bale && {
        id: bale.id,
        code: bale.code,
        baleNo: bale.baleNo,
        rollCount: bale.rollCount,
        status: bale.status,
      },
      receipt: receipt && {
        id: receipt.id,
        receiptNo: receipt.receiptNo,
        receivedBy: receipt.receivedBy,
        createdAt: receipt.createdAt,
      },
      packing: list && {
        id: list.id,
        listNo: list.listNo,
        status: list.status,
        invoiceNo: list.invoiceNo,
        poNo: list.poNo,
        containerNo: list.containerNo,
        deliveryDate: list.deliveryDate,
      },
    };
  }
}
