/** Jenis kode pada label: BAR = Code 128 (default), QR = QR Code. */
export type LabelCodeKind = "BAR" | "QR";

/** Mode cetak: THERMAL = satu label per halaman (printer label), A4 = banyak label per lembar kertas biasa. */
export type PrintMode = "THERMAL" | "A4";

/** Orientasi kertas A4; AUTO memilih yang memuat label terbanyak per lembar. */
export type A4Orientation = "AUTO" | "PORTRAIT" | "LANDSCAPE";

/** Mesin yang dipasang pada material item (bagian dari GET /material-item). */
export interface MachineOption {
  id: number;
  machineCode: string;
  /** Kode 2 digit untuk bagian ① Lot No.; null bila belum diisi di Master Mesin. */
  lotCode: string | null;
  isActive: boolean;
}

/** Material item dari GET /material-item. */
export interface MaterialItemRow {
  id: number;
  materialCode: string;
  productName: string;
  spec: string;
  weight: number;
  length: number;
  unit: string;
  manufacturer: string;
  paperColor: string; // hex #RRGGBB
  paperColorName: string;
  /** Simbol legenda untuk label thermal (kunci di labelSymbols.ts); null = data lama yang belum dipilih. */
  paperSymbol: string | null;
  /** Setting No. Lot: mesin yang boleh dipakai (urut Kode Mesin). */
  machines: MachineOption[];
  /** Jumlah roll kecil per winder roll; null = data lama yang belum dilengkapi. */
  rollsPerWinder: number | null;
  /** Toleransi +/- jumlah roll per winder roll (0 = harus pas). */
  rollsPerWinderTolerance: number;
  /** Jumlah roll kecil per bal untuk packing list; null = belum disetting (bal ditutup manual). */
  rollsPerBale: number | null;
  rollsPerBaleTolerance: number;
  isActive: boolean;
}

/** Data minimum yang dibutuhkan untuk menggambar satu label (dipakai preview dan cetak). */
export interface StickerView {
  lotNo: string;
  materialCode: string;
  productName: string;
  spec: string;
  weight: number;
  length: number;
  unit: string;
  manufacturer: string;
  hole: number | null;
  addition: number | null;
  picName: string;
  /** Legenda label (snapshot saat cetak); kosong pada stiker lama = legenda tidak dicetak. */
  paperColor?: string | null;
  paperColorName?: string | null;
  paperSymbol?: string | null;
}

export type StickerStatus = "PRINTED" | "VOID";

/** Stiker dari GET /sticker (sama dengan StickerView + data riwayat). */
export interface StickerRow extends StickerView {
  id: number;
  status: StickerStatus;
  printCount: number;
  lastPrintedAt: string;
  createdAt: string;
  voidReason: string | null;
  /** Penanda satu kali cetak (satu winder roll); null = stiker lama. */
  batchId: string | null;
  /** Posisi logistik: PENDING = belum masuk gudang, IN_STOCK = di gudang, SHIPPED = dikirim. */
  stockStatus: "PENDING" | "IN_STOCK" | "SHIPPED";
  /** Bal tempat roll berada; null = belum masuk bal. */
  baleId: number | null;
  /** Komponen Lot No.; null pada stiker format lama (sebelum setting No. Lot). */
  machineId: number | null;
  machineCode: string | null;
  lotBatch: number | null;
  winderNo: number | null;
  slitterNo: number | null;
  widthNo: number | null;
}

/** Satu kelompok cetakan (satu winder roll) dari GET /sticker/bundles. batchId null = stiker lama (satu stiker). */
export interface StickerBundle {
  key: string;
  batchId: string | null;
  createdAt: string;
  picName: string;
  machineCode: string | null;
  lotBatch: number | null;
  winderNo: number | null;
  slitterNo: number | null;
  count: number;
  voidCount: number;
  stickers: StickerRow[];
}

/** Simbol legenda yang sudah dipakai material item, dari GET /material-item/symbols/used. */
export interface UsedSymbol {
  symbol: string;
  materialItemId: number;
  materialCode: string;
}

/** Opsi PIC dari GET /sticker/pics. */
export interface PicOption {
  id: number;
  fullname: string;
  username: string;
}

export interface PageMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PageMeta;
}
