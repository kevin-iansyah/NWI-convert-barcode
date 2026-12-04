/* ==========================================================================
 * PENOMORAN LOT: MMYBB L - DDWWW - S XX  (contoh: 215101-01001-101)
 *
 *   ① MM  Mesin       2 digit  Master Mesin (Machine.lotCode)
 *   ② Y   Tahun       1 digit  digit terakhir tahun (2025 -> 5), otomatis
 *   ③ BB  Bulan       2 digit  otomatis
 *   ④ L   Lot         1 digit  manual (batch produksi)
 *   ⑤ DD  Tanggal     2 digit  otomatis
 *   ⑥ WWW Winder Roll 3 digit  manual (roll besar), input 1 -> 001, 11 -> 011
 *   ⑦ S   Slitter     1 digit  manual
 *   ⑧ XX  Width       2 digit  otomatis, lanjut 01, 02, 03, ... (roll kecil hasil potong)
 *
 * "Winder key" = Lot No. sampai ⑥ (mis. "215101-01001"), yaitu penanda satu roll besar.
 * Selama winder key sama, nomor width ⑧ melanjutkan dari cetakan sebelumnya, walau Slitter ⑦
 * berbeda (roll besar yang sama dipotong menjadi roll-roll kecil).
 * ========================================================================== */

/** Zona waktu pabrik; tanggal pada Lot No. mengikuti zona ini, bukan zona server. */
export const LABEL_TIMEZONE = 'Asia/Jakarta';

/** Offset zona waktu di atas (Asia/Jakarta tidak memakai DST), dipakai untuk filter tanggal. */
export const LABEL_TZ_OFFSET = '+07:00';

/** Jumlah digit nomor width (⑧) dan nilai terbesar yang masih muat (99). */
export const WIDTH_DIGITS = 2;
export const MAX_WIDTH_NO = 10 ** WIDTH_DIGITS - 1;

/** Bagian tanggal pada Lot No. menurut zona waktu pabrik. */
export interface LotDateParts {
  /** ② 1 digit terakhir tahun. */
  year: string;
  /** ③ 2 digit. */
  month: string;
  /** ⑤ 2 digit. */
  day: string;
}

/** Isian yang membentuk winder key (selain tanggal). */
export interface WinderKeyInput {
  /** ① Kode 2 digit mesin (Machine.lotCode). */
  machineLotCode: string;
  /** ④ 1 sampai 9. */
  lotBatch: number;
  /** ⑥ 1 sampai 999. */
  winderNo: number;
}

/** Tahun (1 digit), bulan, dan tanggal menurut zona waktu pabrik, mis. 2026-11-25 -> 6, "11", "25". */
export function toDateParts(date: Date = new Date()): LotDateParts {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: LABEL_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return { year: get('year').slice(-1), month: get('month'), day: get('day') };
}

/** Susun winder key (Lot No. sampai Winder, tanpa Slitter dan Width), mis. "215101-01001". */
export function buildWinderKey(
  input: WinderKeyInput,
  date: LotDateParts,
): string {
  const winder = String(input.winderNo).padStart(3, '0');
  return `${input.machineLotCode}${date.year}${date.month}${input.lotBatch}-${date.day}${winder}`;
}

/** Susun Lot No. lengkap, mis. ("215101-01001", 1, 1) -> "215101-01001-101". */
export function formatLotNo(
  winderKey: string,
  slitterNo: number,
  widthNo: number,
): string {
  return `${winderKey}-${slitterNo}${String(widthNo).padStart(WIDTH_DIGITS, '0')}`;
}
