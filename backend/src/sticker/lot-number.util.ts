/* ==========================================================================
 * PENOMORAN LOT: YYMMDD-LL-NNNN
 *   YYMMDD = tanggal (zona waktu pabrik), LL = kode lini, NNNN = urutan harian per lini.
 * Format masih sementara untuk demo; ubah di file ini saja bila aturan final berbeda.
 * ========================================================================== */

/** Zona waktu pabrik; tanggal pada Lot No. mengikuti zona ini, bukan zona server. */
export const LABEL_TIMEZONE = 'Asia/Jakarta';

/** Offset zona waktu di atas (Asia/Jakarta tidak memakai DST), dipakai untuk filter tanggal. */
export const LABEL_TZ_OFFSET = '+07:00';

/** Kode lini bawaan untuk demo; nanti bisa menjadi pilihan lini. */
export const DEFAULT_LINE_CODE = '01';

/** Jumlah digit urutan (NNNN). */
export const LOT_SEQ_DIGITS = 4;

/** Urutan terbesar yang masih muat di format (9999). */
export const MAX_LOT_SEQ = 10 ** LOT_SEQ_DIGITS - 1;

/** Tanggal YYMMDD menurut zona waktu pabrik, mis. 2026-11-25 -> "261125". */
export function toDateKey(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: LABEL_TIMEZONE,
    year: '2-digit',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}${get('month')}${get('day')}`;
}

/** Susun Lot No. dari tanggal, kode lini, dan urutan. */
export function formatLotNo(
  dateKey: string,
  lineCode: string,
  seq: number,
): string {
  return `${dateKey}-${lineCode}-${String(seq).padStart(LOT_SEQ_DIGITS, '0')}`;
}
