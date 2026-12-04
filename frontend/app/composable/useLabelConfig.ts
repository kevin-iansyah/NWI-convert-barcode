import { computed, onMounted, watch } from "vue";
import type { A4Orientation, LabelCodeKind, PrintMode } from "~/types/labelTypes";


export interface LabelConfig {
  kind: LabelCodeKind;
  /** Mode cetak terakhir dipakai; dipilih ulang di dialog cetak setiap kali mencetak. */
  mode: PrintMode;
  /** Ukuran label per mode (label A4 biasanya lebih kecil dari label thermal). */
  thermalWidthMm: number;
  thermalHeightMm: number;
  a4WidthMm: number;
  a4HeightMm: number;
  orientation: A4Orientation;
}

const STORAGE_KEY = "label_print_config";

/**
 * Tampilkan pilihan Barcode (Code 128) di pengaturan dan preview? Saat ini false: label dicetak QR Code.
 * Ubah ke true bila Barcode dibutuhkan lagi (pengaturan Barcode yang tersimpan di browser baru dipakai setelah itu).
 */
export const SHOW_BAR_OPTION = false;

/** Nilai awal untuk demo; ukuran final menyesuaikan kertas dan printer. */
const DEFAULTS: LabelConfig = {
  kind: "QR",
  mode: "THERMAL",
  thermalWidthMm: 100,
  thermalHeightMm: 60,
  a4WidthMm: 100,
  a4HeightMm: 60,
  orientation: "AUTO",
};

const clamp = (n: number, min: number, max: number, fallback: number) => (Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback);

/** Rapikan nilai dari localStorage / input agar selalu valid. Config lama (widthMm/heightMm) dibaca sebagai ukuran thermal. */
export function sanitizeLabelConfig(raw: (Partial<LabelConfig> & { widthMm?: number; heightMm?: number }) | null | undefined): LabelConfig {
  return {
    kind: SHOW_BAR_OPTION && raw?.kind === "BAR" ? "BAR" : "QR",
    mode: raw?.mode === "A4" ? "A4" : "THERMAL",
    thermalWidthMm: clamp(Number(raw?.thermalWidthMm ?? raw?.widthMm), 20, 300, DEFAULTS.thermalWidthMm),
    thermalHeightMm: clamp(Number(raw?.thermalHeightMm ?? raw?.heightMm), 15, 300, DEFAULTS.thermalHeightMm),
    a4WidthMm: clamp(Number(raw?.a4WidthMm), 20, 200, DEFAULTS.a4WidthMm),
    a4HeightMm: clamp(Number(raw?.a4HeightMm), 15, 280, DEFAULTS.a4HeightMm),
    orientation: raw?.orientation === "PORTRAIT" || raw?.orientation === "LANDSCAPE" ? raw.orientation : "AUTO",
  };
}

/* ---------- Tata letak A4 ---------- */

/** Margin kertas (di atas area tidak-tercetak printer biasa) dan jarak antar label, dalam mm. */
export const A4_MARGIN_MM = 8;
export const A4_GAP_MM = 3;

export interface A4Layout {
  orientation: "PORTRAIT" | "LANDSCAPE";
  pageWidthMm: number;
  pageHeightMm: number;
  cols: number;
  rows: number;
  /** Jumlah label per lembar (minimal 1). */
  perPage: number;
  /** false bila label lebih besar dari area cetak A4 (akan terpotong). */
  fits: boolean;
}

const fitCount = (usable: number, size: number) => Math.floor((usable + A4_GAP_MM) / (size + A4_GAP_MM));

/** Hitung berapa label muat dalam satu lembar A4; AUTO memilih orientasi yang memuat terbanyak. */
export function computeA4Layout(widthMm: number, heightMm: number, orientation: A4Orientation): A4Layout {
  const build = (o: "PORTRAIT" | "LANDSCAPE"): A4Layout => {
    const landscape = o === "LANDSCAPE";
    const pageWidthMm = landscape ? 297 : 210;
    const pageHeightMm = landscape ? 210 : 297;
    const cols = fitCount(pageWidthMm - 2 * A4_MARGIN_MM, Number(widthMm));
    const rows = fitCount(pageHeightMm - 2 * A4_MARGIN_MM, Number(heightMm));
    const safeCols = Math.max(1, cols);
    const safeRows = Math.max(1, rows);
    return { orientation: o, pageWidthMm, pageHeightMm, cols: safeCols, rows: safeRows, perPage: safeCols * safeRows, fits: cols > 0 && rows > 0 };
  };

  if (orientation === "AUTO") {
    const portrait = build("PORTRAIT");
    const landscape = build("LANDSCAPE");
    return landscape.perPage > portrait.perPage ? landscape : portrait;
  }
  return build(orientation);
}

/**
 * Pengaturan cetak (jenis kode, mode Thermal/A4, ukuran label dalam mm) yang dipakai bersama semua
 * komponen dan disimpan di browser (localStorage), jadi tidak hilang saat reload.
 * `size` = ukuran label untuk mode yang sedang aktif.
 */
export function useLabelConfig() {
  const config = useState<LabelConfig>("label-config", () => ({ ...DEFAULTS }));
  const loaded = useState("label-config-loaded", () => false);

  onMounted(() => {
    if (loaded.value) return;
    loaded.value = true;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) config.value = sanitizeLabelConfig(JSON.parse(raw));
    } catch {
      // abaikan: pakai nilai default
    }
  });

  watch(
    config,
    (v) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(v));
      } catch {
        // abaikan: penyimpanan tidak tersedia
      }
    },
    { deep: true },
  );

  const size = computed(() => (config.value.mode === "A4" ? { widthMm: config.value.a4WidthMm, heightMm: config.value.a4HeightMm } : { widthMm: config.value.thermalWidthMm, heightMm: config.value.thermalHeightMm }));

  return { config, size };
}