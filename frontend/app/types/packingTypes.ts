export type PackingStatus = "DRAFT" | "FINAL" | "CANCELLED";

/** Isian header packing list di form (semua teks agar mudah diikat ke input). */
export interface PackingHeaderForm {
  productName: string;
  invoiceNo: string;
  poNo: string;
  containerNo: string;
  deliveryDate: string; // YYYY-MM-DD atau kosong
  startNo: string | number;
  signerLeft: string;
  signerRight: string;
  note: string;
}

/** Satu roll pada dokumen; hole dan addition (= "Joint") dari data stiker. */
export interface PackingRoll {
  lotNo: string;
  hole: number | null;
  addition: number | null;
}

/** Satu bal pada packing list; docNo = nomor bal di dokumen (nomor awal + urutan). */
export interface PackingBale {
  id: number;
  code: string | null;
  docNo: number;
  receiptId: number;
  rollCount: number;
  outOfRange: boolean;
  rolls: PackingRoll[];
}

/** Packing list dari GET /packing/lists. */
export interface PackingListRow {
  id: number;
  listNo: string | null;
  status: PackingStatus;
  materialItemId: number;
  materialCode: string;
  productName: string;
  invoiceNo: string | null;
  poNo: string | null;
  containerNo: string | null;
  deliveryDate: string | null; // YYYY-MM-DD
  startNo: number;
  signerLeft: string | null;
  signerRight: string | null;
  note: string | null;
  createdBy: string | null;
  createdAt: string;
  finalizedAt: string | null;
  finalizedBy: string | null;
  cancelledAt: string | null;
  cancelledBy: string | null;
  cancelReason: string | null;
  snapshotBales: { code: string | null; rollCount: number }[] | null;
  baleCount: number;
  rollCount: number;
}

export interface PackingListDetail extends PackingListRow {
  bales: PackingBale[];
}

/** Bal di gudang yang masih bebas (GET /packing/available-bales). */
export interface AvailableBale {
  id: number;
  code: string | null;
  receiptId: number;
  baleNo: number;
  rollCount: number;
  lotNos: string[];
  outOfRange: boolean;
  createdAt: string;
}

/** Hasil penelusuran satu Lot No. (GET /packing/trace). */
export interface TraceResult {
  sticker: {
    id: number;
    lotNo: string;
    materialCode: string;
    productName: string;
    status: "PRINTED" | "VOID";
    stockStatus: "PENDING" | "IN_STOCK" | "SHIPPED";
    machineCode: string | null;
    hole: number | null;
    addition: number | null;
    picName: string;
    printCount: number;
    voidReason: string | null;
    createdAt: string;
  };
  bale: { id: number; code: string | null; baleNo: number; rollCount: number; status: "IN_STOCK" | "SHIPPED" | "CANCELLED" } | null;
  receipt: { id: number; receiptNo: string | null; receivedBy: string | null; createdAt: string } | null;
  packing: { id: number; listNo: string | null; status: PackingStatus; invoiceNo: string | null; poNo: string | null; containerNo: string | null; deliveryDate: string | null } | null;
}
