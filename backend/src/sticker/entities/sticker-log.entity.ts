import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { StickerAction } from './sticker-status.enum';

/** Catatan setiap reprint dan void: siapa, kapan, dan alasannya. */
@Entity('sticker_logs')
export class StickerLog {
  @PrimaryGeneratedColumn()
  id!: number;

  @Index()
  @Column({ type: 'int' })
  stickerId!: number;

  /** Snapshot Lot No. agar log mudah dibaca tanpa join. */
  @Column({ type: 'varchar', length: 30 })
  lotNo!: string;

  @Column({ type: 'enum', enum: StickerAction })
  action!: StickerAction;

  @Column({ type: 'varchar', length: 255 })
  reason!: string;

  /** Username pelaku (akun login bersama), bila tersedia. */
  @Column({ type: 'varchar', length: 50, nullable: true })
  actor!: string | null;

  @CreateDateColumn()
  createdAt!: Date;
}
