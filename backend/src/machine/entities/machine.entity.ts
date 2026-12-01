import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('machine')
export class Machine {
  @PrimaryGeneratedColumn()
  id!: number;

  /** Kode/identitas mesin untuk tampilan (mis. MC-001). */
  @Column({ unique: true, length: 50 })
  machineCode!: string;

  /**
   * Kode 2 digit mesin yang menjadi bagian ① (Machine No.) pada Lot No., mis. "21". Unik.
   * Nullable agar data lama (yang dibuat sebelum kolom ini ada) tidak gagal saat sinkronisasi;
   * untuk mesin baru wajib diisi lewat DTO, dan mesin lama dilengkapi lewat Edit.
   * Mengubahnya tidak mengubah Lot No. yang sudah tercetak (disimpan sebagai teks di stiker).
   */
  @Column({ type: 'varchar', length: 2, unique: true, nullable: true })
  lotCode!: string | null;

  /** false = dinonaktifkan: tidak dipakai/ditampilkan untuk operator, riwayat tetap utuh. */
  @Column({ type: 'boolean', default: true })
  isActive!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
