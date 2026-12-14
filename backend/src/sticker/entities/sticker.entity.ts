import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { MaterialItem } from '../../material-item/entities/material-item.entity';
import { StickerStatus, StickerStock } from './sticker-status.enum';

/** Kolom decimal dikembalikan driver sebagai string; transformer ini mengubahnya kembali ke number. */
const decimalToNumber = {
  to: (value?: number | null) => value,
  from: (value?: string | null) => (value == null ? null : Number(value)),
};

/**
 * Satu baris = satu stiker/roll. Data material item dan PIC disimpan sebagai SNAPSHOT
 * saat cetak, sehingga perubahan master tidak mengubah riwayat label yang sudah tercetak.
 *
 * Lot No. hanya unik dalam satu Material Code: material berbeda boleh punya Lot No. yang sama.
 */
@Entity('stickers')
@Unique(['materialCode', 'lotNo'])
@Index(['materialItemId', 'createdAt'])
export class Sticker {
  @PrimaryGeneratedColumn()
  id!: number;

  /** Lot No., mis. 215101-01001-101. Unik per Material Code (bukan unik global). */
  @Index()
  @Column({ type: 'varchar', length: 30 })
  lotNo!: string;

  /**
   * Penanda satu kali cetak (satu winder roll): semua stiker hasil satu createBatch berbagi batchId.
   * Null = stiker lama (sebelum ada pengelompokan), tampil sebagai stiker tunggal.
   */
  @Index()
  @Column({ type: 'varchar', length: 36, nullable: true })
  batchId!: string | null;

  /* --- Komponen Lot No. (null = stiker format lama, sebelum setting No. Lot) --- */

  /** Mesin yang dipilih operator (tanpa FK agar riwayat tetap utuh). */
  @Column({ type: 'int', nullable: true })
  machineId!: number | null;

  /** Snapshot Kode Mesin untuk tampilan (mis. MC-001). */
  @Column({ type: 'varchar', length: 50, nullable: true })
  machineCode!: string | null;

  /** ④ Lot (batch produksi), 1 digit. */
  @Column({ type: 'int', nullable: true })
  lotBatch!: number | null;

  /** ⑥ Winder Roll (roll besar), 1 sampai 999. */
  @Column({ type: 'int', nullable: true })
  winderNo!: number | null;

  /** ⑦ Slitter, 1 digit. */
  @Column({ type: 'int', nullable: true })
  slitterNo!: number | null;

  /** ⑧ Width (roll kecil hasil potong), otomatis berurutan. */
  @Column({ type: 'int', nullable: true })
  widthNo!: number | null;

  /* --- Relasi ke master (item tidak pernah dihapus, hanya dinonaktifkan) --- */
  @Column({ type: 'int' })
  materialItemId!: number;

  @ManyToOne(() => MaterialItem, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'materialItemId' })
  materialItem?: MaterialItem;

  /* --- Snapshot material item saat cetak --- */
  @Column({ type: 'varchar', length: 50 })
  materialCode!: string;

  @Column({ type: 'varchar', length: 100 })
  productName!: string;

  @Column({ type: 'varchar', length: 50 })
  spec!: string;

  @Column({
    type: 'decimal',
    precision: 8,
    scale: 2,
    transformer: decimalToNumber,
  })
  weight!: number;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimalToNumber,
  })
  length!: number;

  @Column({ type: 'varchar', length: 20 })
  unit!: string;

  @Column({ type: 'varchar', length: 100 })
  manufacturer!: string;

  /* --- Snapshot legenda label (null = stiker lama, legenda tidak dicetak) --- */
  @Column({ type: 'varchar', length: 7, nullable: true })
  paperColor!: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  paperColorName!: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  paperSymbol!: string | null;

  /* --- PIC (snapshot; tanpa FK agar riwayat tetap utuh bila akun PIC dihapus) --- */
  @Column({ type: 'int' })
  picId!: number;

  @Column({ type: 'varchar', length: 100 })
  picName!: string;

  /* --- Diisi operator per stiker; null = tidak diisi (dicetak "-") --- */
  @Column({ type: 'int', nullable: true })
  hole!: number | null;

  @Column({ type: 'int', nullable: true })
  addition!: number | null;

  /* --- Status & riwayat cetak --- */
  @Index()
  @Column({ type: 'enum', enum: StickerStatus, default: StickerStatus.PRINTED })
  status!: StickerStatus;

  /** Posisi logistik: PENDING = belum masuk gudang, IN_STOCK = di gudang, SHIPPED = sudah dikirim. */
  @Index()
  @Column({ type: 'enum', enum: StickerStock, default: StickerStock.PENDING })
  stockStatus!: StickerStock;

  /** Bal tempat roll ini berada (id bal di sistem); null = belum masuk bal. */
  @Index()
  @Column({ type: 'int', nullable: true })
  baleId!: number | null;

  /** Jumlah kali dicetak (cetak awal = 1, bertambah tiap reprint). */
  @Column({ type: 'int', default: 1 })
  printCount!: number;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  lastPrintedAt!: Date;

  @Column({ type: 'varchar', length: 255, nullable: true })
  voidReason!: string | null;

  @Column({ type: 'timestamp', nullable: true })
  voidedAt!: Date | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
