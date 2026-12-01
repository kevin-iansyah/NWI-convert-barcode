import { onMounted, watch } from "vue";
import type { LabelCodeKind } from "./labelTypes";

interface LabelConfig {
  kind: LabelCodeKind;
  widthMm: number;
  heightMm: number;
}

const STORAGE_KEY = "label_print_config";

/** Nilai awal untuk demo; ukuran final menyesuaikan kertas dan printer. */
const DEFAULTS: LabelConfig = { kind: "BAR", widthMm: 100, heightMm: 60 };

const clamp = (n: number, min: number, max: number, fallback: number) => (Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback);

/** Rapikan nilai dari localStorage / input agar selalu valid. */
export function sanitizeLabelConfig(raw: Partial<LabelConfig> | null | undefined): LabelConfig {
  return {
    kind: raw?.kind === "QR" ? "QR" : "BAR",
    widthMm: clamp(Number(raw?.widthMm), 20, 300, DEFAULTS.widthMm),
    heightMm: clamp(Number(raw?.heightMm), 15, 300, DEFAULTS.heightMm),
  };
}

/**
 * Pengaturan cetak (jenis kode + ukuran label dalam mm) yang dipakai bersama semua komponen
 * dan disimpan di browser (localStorage), jadi tidak hilang saat reload.
 * Default: BAR, 100 x 60 mm.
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

  return { config };
}
