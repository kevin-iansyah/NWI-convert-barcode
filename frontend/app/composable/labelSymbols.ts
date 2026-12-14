/**
 * Simbol legenda label untuk printer thermal (hitam-putih). Digambar sebagai SVG (viewBox 24x24,
 * mengikuti warna teks) sehingga tidak bergantung pada font dan tetap tajam di printer 203 dpi.
 * Kunci harus sama dengan LABEL_SYMBOL_KEYS di backend (material-item/label-symbols.ts).
 */
export interface LabelSymbol {
  key: string;
  name: string;
  /** Isi elemen <svg viewBox="0 0 24 24"> */
  svg: string;
}

const OUT = 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"';

export const LABEL_SYMBOLS: LabelSymbol[] = [
  { key: "circle", name: "Lingkaran", svg: '<circle cx="12" cy="12" r="9"/>' },
  { key: "circle-outline", name: "Lingkaran kosong", svg: `<circle cx="12" cy="12" r="8" ${OUT}/>` },
  { key: "circle-dot", name: "Lingkaran titik", svg: `<circle cx="12" cy="12" r="8.5" ${OUT}/><circle cx="12" cy="12" r="3.6"/>` },
  { key: "circle-half", name: "Lingkaran setengah", svg: `<circle cx="12" cy="12" r="8.5" ${OUT}/><path d="M12 3.5 A8.5 8.5 0 0 1 12 20.5 Z"/>` },
  { key: "square", name: "Kotak", svg: '<rect x="3.5" y="3.5" width="17" height="17"/>' },
  { key: "square-outline", name: "Kotak kosong", svg: `<rect x="4.5" y="4.5" width="15" height="15" ${OUT}/>` },
  { key: "square-cross", name: "Kotak silang", svg: `<rect x="4.5" y="4.5" width="15" height="15" ${OUT}/><path d="M4.5 4.5 L19.5 19.5 M19.5 4.5 L4.5 19.5" ${OUT}/>` },
  { key: "triangle", name: "Segitiga", svg: '<path d="M12 3 L22 21 H2 Z"/>' },
  { key: "triangle-outline", name: "Segitiga kosong", svg: `<path d="M12 4.5 L20.5 20 H3.5 Z" ${OUT}/>` },
  { key: "triangle-down", name: "Segitiga terbalik", svg: '<path d="M2 3 H22 L12 21 Z"/>' },
  { key: "triangle-right", name: "Segitiga kanan", svg: '<path d="M4 2 L22 12 L4 22 Z"/>' },
  { key: "diamond", name: "Belah ketupat", svg: '<path d="M12 2 L22 12 L12 22 L2 12 Z"/>' },
  { key: "diamond-outline", name: "Belah ketupat kosong", svg: `<path d="M12 3.5 L20.5 12 L12 20.5 L3.5 12 Z" ${OUT}/>` },
  { key: "star", name: "Bintang", svg: '<path d="M12 2 L14.9 8.6 L22 9.3 L16.6 14 L18.2 21 L12 17.3 L5.8 21 L7.4 14 L2 9.3 L9.1 8.6 Z"/>' },
  { key: "star-outline", name: "Bintang kosong", svg: `<path d="M12 3.5 L14.5 9.3 L20.6 9.9 L16 14 L17.4 20 L12 16.9 L6.6 20 L8 14 L3.4 9.9 L9.5 9.3 Z" ${OUT}/>` },
  { key: "plus", name: "Plus", svg: '<path d="M9 2 H15 V9 H22 V15 H15 V22 H9 V15 H2 V9 H9 Z"/>' },
  { key: "cross", name: "Silang", svg: '<path d="M5 2 L12 9 L19 2 L22 5 L15 12 L22 19 L19 22 L12 15 L5 22 L2 19 L9 12 L2 5 Z"/>' },
  { key: "hexagon", name: "Segi enam", svg: '<path d="M12 2 L21 7 V17 L12 22 L3 17 V7 Z"/>' },
  { key: "pentagon", name: "Segi lima", svg: '<path d="M12 2 L22 9.5 L18 21.5 H6 L2 9.5 Z"/>' },
  { key: "octagon", name: "Segi delapan", svg: '<path d="M8 2 H16 L22 8 V16 L16 22 H8 L2 16 V8 Z"/>' },
  { key: "arrow-up", name: "Panah atas", svg: '<path d="M12 2 L22 13 H16 V22 H8 V13 H2 Z"/>' },
  { key: "heart", name: "Hati", svg: '<path d="M12 21 C5 15 2 11.5 2 8 A5 5 0 0 1 12 6 A5 5 0 0 1 22 8 C22 11.5 19 15 12 21 Z"/>' },
  { key: "bars", name: "Garis", svg: '<rect x="2.5" y="4" width="19" height="3.6"/><rect x="2.5" y="10.2" width="19" height="3.6"/><rect x="2.5" y="16.4" width="19" height="3.6"/>' },
];

/** Isi SVG simbol berdasarkan kunci; "" bila kunci tidak dikenal atau kosong. */
export const symbolSvg = (key?: string | null) => LABEL_SYMBOLS.find((s) => s.key === key)?.svg ?? "";

/** Nama tampilan simbol; "" bila tidak dikenal. */
export const symbolName = (key?: string | null) => LABEL_SYMBOLS.find((s) => s.key === key)?.name ?? "";

/** Markup <svg> lengkap untuk satu simbol (mengikuti warna teks), dipakai lewat v-html; "" bila kunci tidak dikenal. */
export const symbolMarkup = (key?: string | null) => {
  const inner = symbolSvg(key);
  return inner ? `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${inner}</svg>` : "";
};
