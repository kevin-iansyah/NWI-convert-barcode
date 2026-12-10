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

  /** Warna legenda pada label (kertas label kini putih semua), kode hex '#RRGGBB' (mis. '#F6D35B'). Dicetak sebagai penanda hanya di mode cetak A4. */
  @Column({ type: 'varchar', length: 7 })
  paperColor!: string;

  /** Nama warna pada legenda label (mis. 'Kuning'); tercetak sebagai teks sehingga tetap terbaca di printer thermal. */
  @Column({ type: 'varchar', length: 30 })
  paperColorName!: string;

  /**
   * Simbol legenda untuk label thermal (hitam-putih), kunci dari LABEL_SYMBOL_KEYS; unik antar material item.
   * Nullable agar data lama tidak gagal saat sinkronisasi; untuk material baru wajib diisi lewat DTO.
   */
  @Column({ type: 'varchar', length: 20, unique: true, nullable: true })
  paperSymbol!: string | null;

  /* ----- Setting No. Lot ----- */

  /**
   * Mesin yang boleh dipakai untuk memproduksi material ini (boleh lebih dari satu).
   * Kode lot mesin (Machine.lotCode) menjadi bagian ① Lot No.
   */
  @ManyToMany(() => Machine)
  @JoinTable({ name: 'material_item_machines' })
  machines!: Machine[];

  /**
   * Jumlah roll kecil dari satu winder roll (roll besar), mis. 34. Rentang yang diterima saat cetak:
   * rollsPerWinder ± rollsPerWinderTolerance.
   * Nullable agar data lama (dibuat sebelum kolom ini ada) tidak gagal saat sinkronisasi;
   * untuk material baru wajib diisi lewat DTO, material lama dilengkapi lewat Edit.
   */
  @Column({ type: 'int', nullable: true })
  rollsPerWinder!: number | null;

  /** Toleransi +/- jumlah roll per winder roll (mis. 4 berarti 34 ± 4 = 30..38). 0 = harus pas. */
  @Column({ type: 'int', default: 0 })
  rollsPerWinderTolerance!: number;

  /* ----- Setting Packing (bal) ----- */

  /**
   * Jumlah roll kecil per bal pada packing list (bal = paket roll yang dikirim; boleh berisi roll dari beberapa
   * winder). Opsional: bila diisi, bal otomatis tertutup saat jumlah ini tercapai; bila kosong, bal ditutup manual.
   */
  @Column({ type: 'int', nullable: true })
  rollsPerBale!: number | null;

  /** Toleransi +/- jumlah roll per bal (0 = harus pas). */
  @Column({ type: 'int', default: 0 })
  rollsPerBaleTolerance!: number;

  /** false = dinonaktifkan: tidak muncul untuk operator, riwayat lama tetap utuh. */
  @Column({ type: 'boolean', default: true })
  isActive!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
