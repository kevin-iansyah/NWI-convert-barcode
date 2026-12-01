import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { Machine } from '../../machine/entities/machine.entity';

/** Kolom decimal dikembalikan driver sebagai string; transformer ini mengubahnya kembali ke number. */
const decimalToNumber = {
  to: (value?: number | null) => value,
  from: (value?: string | null) => (value == null ? null : Number(value)),
};

/**
 * Master material item: data tetap satu jenis roll (kuning/putih dst.) yang dipakai
 * sebagai sumber isi label. Hole, Addition, PIC, dan Lot No. BUKAN bagian master
 * karena diisi per stiker saat cetak.
 */
@Entity('material_items')
export class MaterialItem {
  @PrimaryGeneratedColumn()
  id!: number;

  /** Code No. pada label (mis. 360374400); unik antar material item. */
  @Column({ type: 'varchar', length: 50, unique: true })
  materialCode!: string;

  /** Product Name pada label (mis. KNI-II-23). */
  @Column({ type: 'varchar', length: 100 })
  productName!: string;

  /** Spesifikasi (mis. 80/mm). */
  @Column({ type: 'varchar', length: 50 })
  spec!: string;

  /** Berat standar per roll dalam kg (mis. 6.44). */
  @Column({
    type: 'decimal',
    precision: 8,
    scale: 2,
    transformer: decimalToNumber,
  })
  weight!: number;

  /** Panjang standar per roll dalam meter (mis. 3500). */
  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimalToNumber,
  })
  length!: number;

  /** Satuan kemasan pada label ("x 1 roll"). */
  @Column({ type: 'varchar', length: 20, default: 'ROLL' })
  unit!: string;

  @Column({
    type: 'varchar',
    length: 100,
    default: 'PT. UNICHARM NONWOVEN INDONESIA',
  })
  manufacturer!: string;

  /** Warna kertas label yang harus terpasang di printer, kode hex '#RRGGBB' (mis. '#F6D35B'). Tidak ikut dicetak. */
  @Column({ type: 'varchar', length: 7 })
  paperColor!: string;

  /** Nama warna untuk peringatan ke operator (mis. 'Kuning'). */
  @Column({ type: 'varchar', length: 30 })
  paperColorName!: string;

  /* ----- Setting No. Lot ----- */

  /**
   * Mesin yang boleh dipakai untuk memproduksi material ini (boleh lebih dari satu).
   * Kode lot mesin (Machine.lotCode) menjadi bagian ① Lot No.
   */
  @ManyToMany(() => Machine)
  @JoinTable({ name: 'material_item_machines' })
  machines!: Machine[];

  /**
   * Jumlah roll kecil dari satu roll besar (per bundle), angka pasti (mis. 4).
   * Nullable agar data lama (dibuat sebelum kolom ini ada) tidak gagal saat sinkronisasi;
   * untuk material baru wajib diisi lewat DTO, material lama dilengkapi lewat Edit.
   */
  @Column({ type: 'int', nullable: true })
  rollsPerBundle!: number | null;

  /** Toleransi +/- jumlah roll per bundle (mis. 1 berarti 4 ± 1 = 3..5). 0 = harus pas. */
  @Column({ type: 'int', default: 0 })
  rollsPerBundleTolerance!: number;

  /** false = dinonaktifkan: tidak muncul untuk operator, riwayat lama tetap utuh. */
  @Column({ type: 'boolean', default: true })
  isActive!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
