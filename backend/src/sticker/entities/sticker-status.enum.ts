/** Status stiker: PRINTED = sah dan dipakai, VOID = dibatalkan (nomor tidak dihapus agar bisa diaudit). */
export enum StickerStatus {
  PRINTED = 'PRINTED',
  VOID = 'VOID',
}

/**
 * Posisi logistik stiker/roll (terpisah dari StickerStatus agar keabsahan label dan posisi barang tidak tercampur):
 * PENDING = belum masuk gudang, IN_STOCK = di gudang (sudah masuk bal), SHIPPED = sudah dikirim (packing list).
 */
export enum StickerStock {
  PENDING = 'PENDING',
  IN_STOCK = 'IN_STOCK',
  SHIPPED = 'SHIPPED',
}

/** Jenis aksi yang dicatat di log stiker. */
export enum StickerAction {
  REPRINT = 'REPRINT',
  VOID = 'VOID',
}
