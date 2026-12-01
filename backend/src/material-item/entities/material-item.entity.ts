import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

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

  /** false = dinonaktifkan: tidak muncul untuk operator, riwayat lama tetap utuh. */
  @Column({ type: 'boolean', default: true })
  isActive!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
