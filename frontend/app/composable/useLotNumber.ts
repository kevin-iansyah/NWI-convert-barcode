/**
 * Penyusun Lot No. di sisi FE, HANYA untuk preview. Cermin dari lot-number.util.ts di backend:
 *   MM Y BB L - DD WWW - S XX   (contoh 215101-01001-101)
 * Nomor width (XX) ditentukan server saat cetak karena melanjutkan cetakan sebelumnya,
 * jadi preview hanya menampilkan "lot key" (Lot No. tanpa width).
 */

/** Zona waktu pabrik; harus sama dengan LABEL_TIMEZONE di backend. */
const LABEL_TIMEZONE = "Asia/Jakarta";

export interface LotDateParts {
  /** 1 digit terakhir tahun (2026 -> "6"). */
  year: string;
  month: string;
  day: string;
}

export interface LotKeyInput {
  /** Kode 2 digit mesin (Machine.lotCode). */
  machineLotCode: string;
  /** Lot (batch produksi), 1 sampai 9. */
  lotBatch: number;
  /** Winder Roll, 1 sampai 999. */
  winderNo: number;
  /** Slitter, 1 sampai 9. */
  slitterNo: number;
}

/** Tahun (1 digit), bulan, dan tanggal menurut zona waktu pabrik, bukan zona browser. */
export function toDateParts(date: Date = new Date()): LotDateParts {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: LABEL_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return { year: get("year").slice(-1), month: get("month"), day: get("day") };
}

/** Lot No. tanpa width, mis. "215101-01001-1". */
export function buildLotKey(input: LotKeyInput, date: LotDateParts = toDateParts()): string {
  const winder = String(input.winderNo).padStart(3, "0");
  return `${input.machineLotCode}${date.year}${date.month}${input.lotBatch}-${date.day}${winder}-${input.slitterNo}`;
}
