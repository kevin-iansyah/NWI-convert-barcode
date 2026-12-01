<template>
  <Teleport to="body">
    <div id="label-print-root">
      <!-- Aturan cetak: tampilkan HANYA area ini, satu label per halaman sesuai ukuran kertas label -->
      <component :is="'style'" v-html="css" />
      <div v-for="s in stickers" :key="s.lotNo" class="label-print-page">
        <label-sticker :sticker="s" :kind="kind" :width-mm="widthMm" :height-mm="heightMm" />
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { LabelCodeKind, StickerView } from "~/types/labelTypes";

/**
 * Lembar cetak tersembunyi di layar. Saat window.print() dipanggil, semua elemen lain disembunyikan
 * dan @page diatur sebesar label, sehingga dialog print browser langsung memakai ukuran label.
 */
const props = defineProps<{
  stickers: StickerView[];
  kind: LabelCodeKind;
  widthMm: number;
  heightMm: number;
}>();

const css = computed(
  () => `
#label-print-root { display: none; }
@media print {
  @page { size: ${props.widthMm}mm ${props.heightMm}mm; margin: 0; }
  html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
  body > *:not(#label-print-root) { display: none !important; }
  #label-print-root { display: block !important; }
  .label-print-page { width: ${props.widthMm}mm; height: ${props.heightMm}mm; overflow: hidden; break-after: page; page-break-after: always; }
  .label-print-page:last-child { break-after: auto; page-break-after: auto; }
}`,
);
</script>
