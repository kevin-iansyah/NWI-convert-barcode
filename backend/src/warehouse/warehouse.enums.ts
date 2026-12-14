/** Status bal: IN_STOCK = di gudang, SHIPPED = sudah masuk packing list/dikirim, CANCELLED = dibatalkan (roll kembali ke "belum masuk gudang"). */
export enum BaleStatus {
  IN_STOCK = 'IN_STOCK',
  SHIPPED = 'SHIPPED',
  CANCELLED = 'CANCELLED',
}
