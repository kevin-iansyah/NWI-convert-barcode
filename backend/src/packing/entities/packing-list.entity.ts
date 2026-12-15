import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { PackingStatus } from '../packing.enums';

/**
 * Satu packing list = satu produk (material). Bal-nya dikaitkan lewat Bale.packingListId.
 * Isi header (Invoice, PO, Container, tanggal kirim) diketik manual; tanda tangan tetap di kertas.
 */
@Entity('packing_lists')
export class PackingList {
  @PrimaryGeneratedColumn()
  id!: number;

  /** Nomor untuk tampilan, mis. PL00012 (diisi setelah id terbentuk). */
  @Column({ type: 'varchar', length: 20, unique: true, nullable: true })
  listNo!: string | null;

  @Index()
  @Column({ type: 'enum', enum: PackingStatus, default: PackingStatus.DRAFT })
  status!: PackingStatus;

  @Column({ type: 'int' })
  materialItemId!: number;

  @Column({ type: 'varchar', length: 50 })
  materialCode!: string;

  /** Nama produk pada dokumen; boleh berbeda dengan label (mis. "FF5J-36 (390)"). Isian awal dari master. */
  @Column({ type: 'varchar', length: 150 })
  productName!: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  invoiceNo!: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  poNo!: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  containerNo!: string | null;

  /** Tanggal kirim (YYYY-MM-DD). */
  @Column({ type: 'date', nullable: true })
  deliveryDate!: string | null;

  /** Nomor bal pertama pada dokumen (mis. 201); bal berikutnya menyambung. */
  @Column({ type: 'int', default: 1 })
  startNo!: number;

  /** Nama penandatangan pada kotak dokumen (tanda tangan tetap di kertas). */
  @Column({ type: 'varchar', length: 50, nullable: true })
  signerLeft!: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  signerRight!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  note!: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  createdBy!: string | null;

  @Column({ type: 'timestamp', nullable: true })
  finalizedAt!: Date | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  finalizedBy!: string | null;

  @Column({ type: 'timestamp', nullable: true })
  cancelledAt!: Date | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  cancelledBy!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  cancelReason!: string | null;

  /** Isi packing list saat dibatalkan (bal dilepas, jadi riwayatnya disimpan di sini untuk audit). */
  @Column({ type: 'simple-json', nullable: true })
  snapshotBales!: { code: string | null; rollCount: number }[] | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
