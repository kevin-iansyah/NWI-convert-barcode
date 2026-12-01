/** Jenis kode pada label: BAR = Code 128 (default), QR = QR Code. */
export type LabelCodeKind = "BAR" | "QR";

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
  /** Setting No. Lot: mesin yang boleh dipakai (urut Kode Mesin). */
  machines: MachineOption[];
  /** Jumlah roll kecil per bundle; null = data lama yang belum dilengkapi. */
  rollsPerBundle: number | null;
  /** Toleransi +/- jumlah roll per bundle (0 = harus pas). */
  rollsPerBundleTolerance: number;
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
  /** Penanda satu kali cetak (bundle); null = stiker lama. */
  batchId: string | null;
  /** Komponen Lot No.; null pada stiker format lama (sebelum setting No. Lot). */
  machineId: number | null;
  machineCode: string | null;
  lotBatch: number | null;
  winderNo: number | null;
  slitterNo: number | null;
  widthNo: number | null;
}

/** Satu bundle (satu kali cetak) dari GET /sticker/bundles. batchId null = stiker lama (satu stiker). */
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