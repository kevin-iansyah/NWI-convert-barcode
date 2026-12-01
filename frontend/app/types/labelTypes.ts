/** Jenis kode pada label: BAR = Code 128 (default), QR = QR Code. */
export type LabelCodeKind = "BAR" | "QR";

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
