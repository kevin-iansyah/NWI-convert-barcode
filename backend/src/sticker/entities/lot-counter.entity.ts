import { Column, Entity, PrimaryGeneratedColumn, Unique } from 'typeorm';

/**
 * Penghitung nomor width (⑧) per (Material Code, winder key). Winder key = Lot No. sampai Winder
 * (tanpa Slitter dan Width), mis. "215101-01001", yaitu penanda satu roll besar. Barisnya dikunci
 * (pessimistic lock) saat mengambil nomor, sehingga tidak ada nomor ganda walau dua PC mencetak
 * bersamaan, dan bundle berikutnya dari roll besar yang sama melanjutkan nomor width sebelumnya
 * (Slitter boleh berbeda).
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

  /** Winder key (nama kolom dipertahankan agar skema tidak berubah), mis. 215101-01001. */
  @Column({ type: 'varchar', length: 20 })
  lotKey!: string;

  /** Nomor width terakhir yang sudah dipakai (0 = belum ada). */
  @Column({ type: 'int', default: 0 })
  lastWidth!: number;
}
