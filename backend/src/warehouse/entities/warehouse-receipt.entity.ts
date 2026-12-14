import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Bale } from './bale.entity';

/**
 * Satu sesi penerimaan barang di gudang: satu material, satu atau banyak bal.
 * Material disimpan sebagai snapshot agar riwayat tetap utuh bila master berubah.
 */
@Entity('warehouse_receipts')
export class WarehouseReceipt {
  @PrimaryGeneratedColumn()
  id!: number;

  /** Nomor penerimaan untuk tampilan, mis. GR00012 (diisi setelah id terbentuk). */
  @Column({ type: 'varchar', length: 20, unique: true, nullable: true })
  receiptNo!: string | null;

  @Column({ type: 'int' })
  materialItemId!: number;

  @Column({ type: 'varchar', length: 50 })
  materialCode!: string;

  @Column({ type: 'varchar', length: 100 })
  productName!: string;

  /** Username penerima (akun login), bila tersedia. */
  @Column({ type: 'varchar', length: 50, nullable: true })
  receivedBy!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  note!: string | null;

  @OneToMany(() => Bale, (bale) => bale.receipt)
  bales?: Bale[];

  /** Waktu penerimaan. */
  @CreateDateColumn()
  createdAt!: Date;
}
