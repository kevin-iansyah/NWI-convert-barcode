<template>
  <Teleport to="body">
    <div id="label-print-root">
      <!-- Aturan cetak: tampilkan HANYA area ini -->
      <component :is="'style'" v-html="css" />

      <!-- A4: beberapa label per lembar, disusun dalam grid -->
      <template v-if="mode === 'A4'">
        <div v-for="(page, i) in pages" :key="i" class="a4-page">
          <label-sticker v-for="s in page" :key="`${i}-${s.lotNo}`" :sticker="s" :kind="kind" :mode="mode" :reprint="reprint" :width-mm="widthMm" :height-mm="heightMm" />
        </div>
      </template>

      <!-- Thermal: satu label per halaman sesuai ukuran kertas label -->
      <template v-else>
        <div v-for="s in stickers" :key="s.lotNo" class="label-print-page">
          <label-sticker :sticker="s" :kind="kind" :mode="mode" :reprint="reprint" :width-mm="widthMm" :height-mm="heightMm" />
        </div>
      </template>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { A4_GAP_MM, A4_MARGIN_MM, computeA4Layout } from "~/composable/useLabelConfig";
import type { A4Orientation, LabelCodeKind, PrintMode, StickerView } from "~/types/labelTypes";

/**
 * Lembar cetak tersembunyi di layar. Saat window.print() dipanggil, semua elemen lain disembunyikan.
 * THERMAL: @page sebesar label, satu label per halaman.
 * A4: @page A4, label disusun dalam grid (kolom x baris dihitung dari ukuran label) dan dipecah per lembar.
 */
const props = withDefaults(
  defineProps<{
    stickers: StickerView[];
    kind: LabelCodeKind;
    mode?: PrintMode;
    widthMm: number;
    heightMm: number;
    orientation?: A4Orientation;
    /** true = cetak ulang: semua label diberi pita REPRINT. */
    reprint?: boolean;
  }>(),
  { mode: "THERMAL", orientation: "AUTO", reprint: false },
);

const layout = computed(() => computeA4Layout(Number(props.widthMm), Number(props.heightMm), props.orientation));

/** Bagi daftar stiker menjadi lembar-lembar A4 sesuai kapasitas per lembar. */
const pages = computed(() => {
  const out: StickerView[][] = [];
  for (let i = 0; i < props.stickers.length; i += layout.value.perPage) {
    out.push(props.stickers.slice(i, i + layout.value.perPage));
  }
  return out;
});

const css = computed(() => {
  const base = `
#label-print-root { display: none; }
@media print {
  html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
  body > *:not(#label-print-root) { display: none !important; }
  #label-print-root { display: block !important; }`;

  if (props.mode === "A4") {
    const l = layout.value;
    // Tinggi lembar dikurangi sedikit agar browser tidak menambah halaman kosong di akhir
    return `${base}
  @page { size: A4 ${l.orientation === "LANDSCAPE" ? "landscape" : "portrait"}; margin: 0; }
  .a4-page { width: ${l.pageWidthMm}mm; height: ${l.pageHeightMm - 0.5}mm; box-sizing: border-box; padding: ${A4_MARGIN_MM}mm; display: grid; grid-template-columns: repeat(${l.cols}, ${props.widthMm}mm); grid-auto-rows: ${props.heightMm}mm; gap: ${A4_GAP_MM}mm; align-content: start; justify-content: start; overflow: hidden; break-after: page; page-break-after: always; }
  .a4-page:last-child { break-after: auto; page-break-after: auto; }
}`;
  }

  return `${base}
  @page { size: ${props.widthMm}mm ${props.heightMm}mm; margin: 0; }
  .label-print-page { width: ${props.widthMm}mm; height: ${props.heightMm}mm; overflow: hidden; break-after: page; page-break-after: always; }
  .label-print-page:last-child { break-after: auto; page-break-after: auto; }
}`;
});
</script>
