/** Status packing list: DRAFT = masih disusun (bal "dipesan"), FINAL = dikunci dan roll berstatus Dikirim, CANCELLED = dibatalkan (bal kembali ke gudang). */
export enum PackingStatus {
  DRAFT = 'DRAFT',
  FINAL = 'FINAL',
  CANCELLED = 'CANCELLED',
}
