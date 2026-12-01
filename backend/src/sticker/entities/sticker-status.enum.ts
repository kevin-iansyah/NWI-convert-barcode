/** Status stiker: PRINTED = sah dan dipakai, VOID = dibatalkan (nomor tidak dihapus agar bisa diaudit). */
export enum StickerStatus {
  PRINTED = 'PRINTED',
  VOID = 'VOID',
}

/** Jenis aksi yang dicatat di log stiker. */
export enum StickerAction {
  REPRINT = 'REPRINT',
  VOID = 'VOID',
}
