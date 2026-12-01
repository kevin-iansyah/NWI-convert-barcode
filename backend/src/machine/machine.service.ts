import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Machine } from './entities/machine.entity';
import { CreateMachineDto } from './dto/create-machine.dto';
import { UpdateMachineDto } from './dto/update-machine.dto';

@Injectable()
export class MachineService {
  constructor(
    @InjectRepository(Machine)
    private readonly machineRepo: Repository<Machine>,
  ) {}

  /* ==========================================================================
   * QUERY & DETAIL
   * ========================================================================== */

  /** Daftar mesin urut Kode Mesin. isActive: true = hanya aktif, false = hanya nonaktif, undefined = semua. */
  async findAll(isActive?: boolean): Promise<Machine[]> {
    return await this.machineRepo.find({
      where: isActive === undefined ? {} : { isActive },
      order: { machineCode: 'ASC' },
    });
  }

  /** Satu mesin berdasarkan id; 404 bila tidak ada. */
  async findOne(id: number): Promise<Machine> {
    const machine = await this.machineRepo.findOne({ where: { id } });
    if (!machine) {
      throw new NotFoundException(`Mesin dengan ID ${id} tidak ditemukan`);
    }
    return machine;
  }

  /* ==========================================================================
   * TAMBAH, UBAH & STATUS
   * ========================================================================== */

  /** Tambah mesin baru; 409 bila Kode Mesin atau Kode Lot sudah dipakai. */
  async create(dto: CreateMachineDto): Promise<Machine> {
    await this.assertUnique(dto);
    const machine = this.machineRepo.create(dto);
    return await this.machineRepo.save(machine);
  }

  /** Ubah mesin (parsial); kode yang diubah harus belum dipakai mesin lain. */
  async update(id: number, dto: UpdateMachineDto): Promise<Machine> {
    const machine = await this.findOne(id);
    await this.assertUnique(dto, id);
    Object.assign(machine, dto);
    return await this.machineRepo.save(machine);
  }

  /** Aktifkan/nonaktifkan mesin. Tidak ada hapus permanen karena mesin dirujuk material dan riwayat stiker. */
  async setActive(id: number, isActive: boolean): Promise<Machine> {
    const machine = await this.findOne(id);
    machine.isActive = isActive;
    return await this.machineRepo.save(machine);
  }

  /* ==========================================================================
   * HELPER
   * ========================================================================== */

  /** Pastikan Kode Mesin dan Kode Lot belum dipakai mesin lain (exceptId = mesin yang sedang diubah). */
  private async assertUnique(
    fields: { machineCode?: string; lotCode?: string },
    exceptId?: number,
  ) {
    if (fields.machineCode) {
      const found = await this.machineRepo.findOne({
        where: { machineCode: fields.machineCode },
      });
      if (found && found.id !== exceptId) {
        throw new ConflictException(
          `Kode mesin ${fields.machineCode} sudah terdaftar`,
        );
      }
    }
    if (fields.lotCode) {
      const found = await this.machineRepo.findOne({
        where: { lotCode: fields.lotCode },
      });
      if (found && found.id !== exceptId) {
        throw new ConflictException(
          `Kode lot ${fields.lotCode} sudah dipakai mesin ${found.machineCode}`,
        );
      }
    }
  }
}
