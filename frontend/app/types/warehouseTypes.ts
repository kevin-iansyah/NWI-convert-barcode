/** Status bal: IN_STOCK = di gudang, SHIPPED = sudah dikirim, CANCELLED = dibatalkan. */
export type BaleStatus = "IN_STOCK" | "SHIPPED" | "CANCELLED";

/** Posisi logistik stiker: PENDING = belum masuk gudang, IN_STOCK = di gudang, SHIPPED = dikirim. */
export type StickerStock = "PENDING" | "IN_STOCK" | "SHIPPED";

/** Satu roll yang bisa dicentang (dari GET /warehouse/available). */
export interface AvailableRoll {
  id: number;
  lotNo: string;
  widthNo: number | null;
  hole: number | null;
  addition: number | null;
}

/** Satu winder roll beserta roll-roll yang belum masuk gudang. */
export interface AvailableWinder {
  /** Lot No. tanpa slitter dan width, mis. 216112-22010. */
  winderKey: string;
  rolls: AvailableRoll[];
  inStockCount: number;
  shippedCount: number;
  printedAt: string;
}

export interface AvailableResponse {
  winders: AvailableWinder[];
  truncated: boolean;
}

export interface BaleRow {
  id: number;
  code: string | null;
  receiptId: number;
  baleNo: number;
  materialItemId: number;
  materialCode: string;
  rollCount: number;
  lotNos: string[];
  outOfRange: boolean;
  /** Packing list yang memakai bal ini; null = bebas. */
  packingListId: number | null;
  status: BaleStatus;
  cancelReason: string | null;
  cancelledAt: string | null;
  cancelledBy: string | null;
  createdAt: string;
}

/** Penerimaan dari GET /warehouse/receipts (jumlah bal dan roll hanya menghitung bal yang tidak dibatalkan). */
export interface ReceiptRow {
  id: number;
  receiptNo: string | null;
  materialItemId: number;
  materialCode: string;
  productName: string;
  receivedBy: string | null;
  note: string | null;
  createdAt: string;
  baleCount: number;
  rollCount: number;
  cancelledBaleCount: number;
}

export interface ReceiptDetail extends ReceiptRow {
  bales: BaleRow[];
}
