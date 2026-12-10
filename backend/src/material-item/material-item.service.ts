import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Not, Repository } from 'typeorm';
import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  toPaginated,
} from 'src/common/pagination/pagination';
import { MaterialItem } from './entities/material-item.entity';
import { Machine } from '../machine/entities/machine.entity';
import { CreateMaterialItemDto } from './dto/create-material-item.dto';
import { UpdateMaterialItemDto } from './dto/update-material-item.dto';

/** Filter daftar material item; semua field opsional. */
export interface MaterialItemListFilter {
  /** Cari di Material Code atau Product Name (tidak peka huruf besar/kecil). */
  search?: string;
  /** true = hanya aktif, false = hanya nonaktif, undefined = semua. */
  isActive?: boolean;
}

@Injectable()
export class MaterialItemService {
  constructor(
    @InjectRepository(MaterialItem)
    private readonly itemRepo: Repository<MaterialItem>,
    @InjectRepository(Machine)
    private readonly machineRepo: Repository<Machine>,
  ) {}

  /* ==========================================================================
   * QUERY & DETAIL
   * ========================================================================== */

  /** Query dasar daftar material item (beserta mesinnya), urut Material Code; dipakai findAll dan findPage. */
  private listQuery(filter: MaterialItemListFilter) {
    const qb = this.itemRepo
      .createQueryBuilder('i')
      .leftJoinAndSelect('i.machines', 'm');

    if (filter.search?.trim()) {
      qb.andWhere(
        '(LOWER(i.materialCode) LIKE :q OR LOWER(i.productName) LIKE :q)',
        { q: `%${filter.search.trim().toLowerCase()}%` },
      );
    }
    if (filter.isActive !== undefined) {
      qb.andWhere('i.isActive = :active', { active: filter.isActive });
    }

    return qb
      .orderBy('i.materialCode', 'ASC')
      .addOrderBy('m.machineCode', 'ASC');
  }

  /** Daftar material item tanpa paginasi, bisa difilter (lihat MaterialItemListFilter). */
  findAll(filter: MaterialItemListFilter) {
    return this.listQuery(filter).getMany();
  }

  /** Daftar material item berhalaman; page dan limit dibatasi ke rentang yang aman. */
  async findPage(
    filter: MaterialItemListFilter,
    page = 1,
    limit = DEFAULT_PAGE_SIZE,
  ) {
    const safePage = Math.max(1, Math.floor(page));
    const safeLimit = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(limit)));
    const [data, total] = await this.listQuery(filter)
      .skip((safePage - 1) * safeLimit)
      .take(safeLimit)
      .getManyAndCount();
    return toPaginated(data, total, safePage, safeLimit);
  }

  /** Satu material item (beserta mesinnya) berdasarkan id; 404 bila tidak ada. */
  async findOne(id: number) {
    const item = await this.itemRepo.findOne({
      where: { id },
      relations: { machines: true },
      order: { machines: { machineCode: 'ASC' } },
    });
    if (!item) {
      throw new NotFoundException(`Material item #${id} tidak ditemukan`);
    }
    return item;
  }

  /** Simbol legenda yang sudah dipakai material item (termasuk yang nonaktif), untuk menonaktifkan pilihan di form. */
  async findUsedSymbols() {
    const items = await this.itemRepo.find({
      where: { paperSymbol: Not(IsNull()) },
      select: { id: true, materialCode: true, paperSymbol: true },
    });
    return items.map((i) => ({
      symbol: i.paperSymbol as string,
      materialItemId: i.id,
      materialCode: i.materialCode,
    }));
  }

  /* ==========================================================================
   * TAMBAH, UBAH & STATUS
   * ========================================================================== */

  /** Tambah material item baru; 409 bila Material Code sudah terdaftar, 400 bila mesin/toleransi tidak valid. */
  async create(dto: CreateMaterialItemDto) {
    const { machineIds, ...data } = dto;
    await this.assertCodeFree(data.materialCode);
    await this.assertSymbolFree(data.paperSymbol);
    this.assertToleranceRange(
      data.rollsPerWinder,
      data.rollsPerWinderTolerance,
      'rollsPerWinder',
    );
    this.assertToleranceRange(
      data.rollsPerBale,
      data.rollsPerBaleTolerance,
      'rollsPerBale',
    );
    const machines = await this.resolveMachines(machineIds);
    const saved = await this.itemRepo.save(
      this.itemRepo.create({ ...data, machines }),
    );
    return this.findOne(saved.id);
  }

  /**
   * Ubah material item (parsial). Material Code boleh diganti selama belum dipakai item lain.
   * machineIds, bila dikirim, MENGGANTI seluruh daftar mesin material ini.
   * Label yang sudah tercetak tidak terpengaruh karena datanya disimpan sebagai snapshot saat cetak.
   */
  async update(id: number, dto: UpdateMaterialItemDto) {
    const { machineIds, ...data } = dto;
    const item = await this.findOne(id);
    if (data.materialCode && data.materialCode !== item.materialCode) {
      await this.assertCodeFree(data.materialCode, id);
    }
    if (data.paperSymbol && data.paperSymbol !== item.paperSymbol) {
      await this.assertSymbolFree(data.paperSymbol, id);
    }
    if (machineIds !== undefined) {
      item.machines = await this.resolveMachines(machineIds);
    }
    Object.assign(item, data);
    this.assertToleranceRange(
      item.rollsPerWinder,
      item.rollsPerWinderTolerance,
      'rollsPerWinder',
    );
    this.assertToleranceRange(
      item.rollsPerBale,
      item.rollsPerBaleTolerance,
      'rollsPerBale',
    );
    await this.itemRepo.save(item);
    return this.findOne(id);
  }

  /** Aktifkan/nonaktifkan material item. Tidak dihapus agar riwayat label tetap bisa ditelusur. */
  async setActive(id: number, isActive: boolean) {
    const item = await this.findOne(id);
    item.isActive = isActive;
    return this.itemRepo.save(item);
  }

  /* ==========================================================================
   * HELPER
   * ========================================================================== */

  /** Pastikan simbol legenda belum dipakai material lain (exceptId = item yang sedang diubah). */
  private async assertSymbolFree(paperSymbol: string, exceptId?: number) {
    const existing = await this.itemRepo.findOne({ where: { paperSymbol } });
    if (existing && existing.id !== exceptId) {
      throw new ConflictException(
        `Simbol ${paperSymbol} sudah dipakai material ${existing.materialCode}`,
      );
    }
  }

  /** Pastikan Material Code belum dipakai item lain (exceptId = item yang sedang diubah). */
  private async assertCodeFree(materialCode: string, exceptId?: number) {
    const existing = await this.itemRepo.findOne({ where: { materialCode } });
    if (existing && existing.id !== exceptId) {
      throw new ConflictException(
        `Material Code ${materialCode} sudah terdaftar`,
      );
    }
  }

  /** Ambil entity mesin dari daftar id; 400 bila ada id yang tidak ditemukan. */
  private async resolveMachines(ids: number[]) {
    const machines = await this.machineRepo.find({ where: { id: In(ids) } });
    if (machines.length !== new Set(ids).size) {
      const found = new Set(machines.map((m) => m.id));
      const missing = ids.filter((id) => !found.has(id));
      throw new BadRequestException(
        `Mesin dengan ID ${missing.join(', ')} tidak ditemukan`,
      );
    }
    return machines;
  }

  /** Toleransi harus lebih kecil dari jumlah roll agar batas bawah (roll - toleransi) tetap minimal 1. */
  private assertToleranceRange(
    rolls: number | null | undefined,
    tolerance: number | null | undefined,
    field: string,
  ) {
    if (rolls != null && (tolerance ?? 0) >= rolls) {
      throw new BadRequestException(
        `${field}Tolerance harus lebih kecil dari ${field}`,
      );
    }
  }
}
