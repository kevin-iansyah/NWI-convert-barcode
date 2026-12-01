import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { MaterialItem } from '../../material-item/entities/material-item.entity';
import { StickerStatus } from './sticker-status.enum';

/** Kolom decimal dikembalikan driver sebagai string; transformer ini mengubahnya kembali ke number. */
const decimalToNumber = {
  to: (value?: number | null) => value,
  from: (value?: string | null) => (value == null ? null : Number(value)),
};

/**
 * Satu baris = satu stiker/roll. Data material item dan PIC disimpan sebagai SNAPSHOT
 * saat cetak, sehingga perubahan master tidak mengubah riwayat label yang sudah tercetak.
 */
@Entity('stickers')
@Index(['materialItemId', 'createdAt'])
export class Sticker {
  @PrimaryGeneratedColumn()
  id!: number;

  /** Lot No. unik, mis. 261125-01-0001. */
  @Column({ type: 'varchar', length: 30, unique: true })
  lotNo!: string;

  @Column({ type: 'varchar', length: 10 })
  lineCode!: string;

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

  @Column({ type: 'decimal', precision: 8, scale: 2, transformer: decimalToNumber })
  weight!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, transformer: decimalToNumber })
  length!: number;

  @Column({ type: 'varchar', length: 20 })
  unit!: string;

  @Column({ type: 'varchar', length: 100 })
  manufacturer!: string;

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
