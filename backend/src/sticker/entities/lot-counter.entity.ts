import { Column, Entity, PrimaryGeneratedColumn, Unique } from 'typeorm';

/**
 * Penghitung nomor width (⑧) per (Material Code, lot key). Lot key = Lot No. tanpa width,
 * mis. "215101-01001-1". Barisnya dikunci (pessimistic lock) saat mengambil nomor, sehingga
 * tidak ada nomor ganda walau dua PC mencetak bersamaan, dan bundle berikutnya dengan lot key
 * yang sama otomatis melanjutkan nomor width sebelumnya.
 *
 * Tabel baru (lot_width_counters) menggantikan lot_counters format lama (tanggal + lini).
 */
@Entity('lot_width_counters')
@Unique(['materialCode', 'lotKey'])
export class LotCounter {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 50 })
  materialCode!: string;

  /** Lot No. tanpa 2 digit width terakhir, mis. 215101-01001-1. */
  @Column({ type: 'varchar', length: 20 })
  lotKey!: string;

  /** Nomor width terakhir yang sudah dipakai (0 = belum ada). */
  @Column({ type: 'int', default: 0 })
  lastWidth!: number;
}
