import { Column, Entity, PrimaryGeneratedColumn, Unique } from 'typeorm';

/**
 * Penghitung urutan Lot No. per (tanggal, lini). Barisnya dikunci (pessimistic lock)
 * saat mengambil nomor, sehingga tidak ada nomor ganda walau dua PC mencetak bersamaan.
 */
@Entity('lot_counters')
@Unique(['dateKey', 'lineCode'])
export class LotCounter {
  @PrimaryGeneratedColumn()
  id!: number;

  /** Tanggal YYMMDD (zona waktu pabrik). */
  @Column({ type: 'varchar', length: 6 })
  dateKey!: string;

  @Column({ type: 'varchar', length: 10 })
  lineCode!: string;

  /** Urutan terakhir yang sudah dipakai hari itu untuk lini ini. */
  @Column({ type: 'int', default: 0 })
  lastSeq!: number;
}
