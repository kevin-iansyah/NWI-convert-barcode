/**
 * Simbol legenda label untuk printer thermal (hitam-putih, tidak bisa mencetak warna).
 * Setiap material item memilih satu simbol yang unik. Kunci harus sama dengan daftar di frontend
 * (composable/labelSymbols.ts); gambar simbolnya digambar di frontend.
 */
export const LABEL_SYMBOL_KEYS = [
  'circle',
  'circle-outline',
  'circle-dot',
  'circle-half',
  'square',
  'square-outline',
  'square-cross',
  'triangle',
  'triangle-outline',
  'triangle-down',
  'triangle-right',
  'diamond',
  'diamond-outline',
  'star',
  'star-outline',
  'plus',
  'cross',
  'hexagon',
  'pentagon',
  'octagon',
  'arrow-up',
  'heart',
  'bars',
] as const;

export type LabelSymbolKey = (typeof LABEL_SYMBOL_KEYS)[number];
