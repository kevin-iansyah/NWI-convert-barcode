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
import { BaleStatus } from '../warehouse.enums';
import { WarehouseReceipt } from './warehouse-receipt.entity';

/**
 * Satu bal = paket roll kecil yang masuk gudang dan dikirim bersama. Dikenali lewat id sistem
 * (tanpa label fisik): memasukkan satu roll pada packing list membawa seluruh isi bal-nya.
 * Daftar Lot No. juga disimpan sebagai snapshot agar riwayat tetap terbaca walau bal dibatalkan.
 */
@Entity('bales')
@Index(['materialItemId', 'status'])
export class Bale {
  @PrimaryGeneratedColumn()
  id!: number;

  /** Kode bal untuk tampilan, mis. BL000123 (diisi setelah id terbentuk). */
  @Column({ type: 'varchar', length: 20, unique: true, nullable: true })
  code!: string | null;

  @Index()
  @Column({ type: 'int' })
  receiptId!: number;

  @ManyToOne(() => WarehouseReceipt, (receipt) => receipt.bales, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'receiptId' })
  receipt?: WarehouseReceipt;

  /** Nomor urut bal di dalam penerimaan (1, 2, 3, ...). */
  @Column({ type: 'int' })
  baleNo!: number;

  @Column({ type: 'int' })
  materialItemId!: number;

  @Column({ type: 'varchar', length: 50 })
  materialCode!: string;

  @Column({ type: 'int' })
  rollCount!: number;

  /** Packing list yang memakai bal ini (draft maupun final); null = bebas. Bal hanya boleh di satu packing list. */
  @Index()
  @Column({ type: 'int', nullable: true })
  packingListId!: number | null;

  /** Urutan bal di packing list (1, 2, ...); nomor bal di dokumen = nomor awal + urutan - 1. */
  @Column({ type: 'int', nullable: true })
  packingPos!: number | null;

  /** Snapshot Lot No. isi bal, urut sesuai input. */
  @Column({ type: 'simple-json' })
  lotNos!: string[];

  /** true = jumlah roll di luar setting "roll per bal ± toleransi" dan dikonfirmasi penerima (mis. bal terakhir). */
  @Column({ type: 'boolean', default: false })
  outOfRange!: boolean;

  @Column({ type: 'enum', enum: BaleStatus, default: BaleStatus.IN_STOCK })
  status!: BaleStatus;

  @Column({ type: 'varchar', length: 255, nullable: true })
  cancelReason!: string | null;

  @Column({ type: 'timestamp', nullable: true })
  cancelledAt!: Date | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  cancelledBy!: string | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
