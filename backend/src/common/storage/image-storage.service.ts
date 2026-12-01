import { BadRequestException, Injectable } from '@nestjs/common';
import { promises as fs } from 'fs';
import { join, resolve, sep } from 'path';
import sharp from 'sharp';

export interface SaveImageOptions {
  /** Lokasi simpan relatif ke folder uploads, mis. 'qcp-photos' atau 'qcp/2026/10'. */
  folder: string;
  /** Nama file. Ekstensi apa pun diabaikan, hasil selalu .webp. */
  filename: string;
  /** Sisi terpanjang maksimum dalam px. Default 1600. */
  maxSize?: number;
  /** Kualitas webp 1-100. Default 80. */
  quality?: number;
  /** Lossless webp (untuk tanda tangan: garis tipis tetap tajam, alpha dipertahankan). */
  lossless?: boolean;
}

export interface SavedImage {
  /** URL publik, mis. /uploads/qcp-photos/abc.webp */
  url: string;
  /** Nama file final yang tersimpan (sudah berekstensi .webp). */
  filename: string;
}

const UPLOAD_ROOT = join(process.cwd(), 'uploads');
const URL_PREFIX = '/uploads';

@Injectable()
export class ImageStorageService {
  /** Kompres, konversi ke webp, lalu simpan di uploads/<folder>/<filename>.webp */
  async saveImage(
    file: Express.Multer.File | undefined,
    opts: SaveImageOptions,
  ): Promise<SavedImage> {
    if (!file) throw new BadRequestException('File gambar wajib diunggah');

    const { dir, filename, urlDir } = this.resolveTarget(
      opts.folder,
      opts.filename,
    );
    const maxSize = opts.maxSize ?? 1600;

    let output: Buffer;
    try {
      output = await sharp(file.buffer)
        .rotate() // hormati orientasi EXIF dari kamera HP
        .resize({
          width: maxSize,
          height: maxSize,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp(
          opts.lossless ? { lossless: true } : { quality: opts.quality ?? 80 },
        )
        .toBuffer();
    } catch {
      throw new BadRequestException('File bukan gambar yang valid');
    }

    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(join(dir, filename), output);

    return { url: `${urlDir}/${filename}`, filename };
  }

  /** Hapus file. Idempotent: file yang sudah tidak ada dianggap berhasil. */
  async remove(folder: string, filename: string): Promise<void> {
    const { dir, filename: stored } = this.resolveTarget(folder, filename);
    try {
      await fs.unlink(join(dir, stored));
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
    }
  }

  /** Validasi folder dan nama file, cegah path traversal. */
  private resolveTarget(folder: string, filename: string) {
    const segments = folder.split('/').filter(Boolean);
    if (!segments.length || segments.some((s) => !/^[\w-]+$/.test(s))) {
      throw new BadRequestException('Lokasi penyimpanan tidak valid');
    }

    const base = filename.replace(/\.[^./\\]+$/, '');
    if (
      !/^[\w.-]+$/.test(base) ||
      base.startsWith('.') ||
      base.includes('..')
    ) {
      throw new BadRequestException('Nama file tidak valid');
    }
    const stored = `${base}.webp`;

    const dir = resolve(UPLOAD_ROOT, ...segments);
    if (!dir.startsWith(UPLOAD_ROOT + sep)) {
      throw new BadRequestException('Lokasi penyimpanan tidak valid');
    }

    return {
      dir,
      filename: stored,
      urlDir: `${URL_PREFIX}/${segments.join('/')}`,
    };
  }
}
