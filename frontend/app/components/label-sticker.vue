<template>
  <div class="lbl" :class="kind === 'QR' ? 'is-qr' : 'is-bar'" :style="{ '--w': widthMm + 'mm', '--h': heightMm + 'mm' }">
    <!-- Cetak ulang: pita hitam bertuliskan REPRINT di atas label agar tidak tertukar dengan cetakan asli -->
    <div v-if="reprint" class="reprint-bar">REPRINT</div>

    <div class="lbl-head">
      <span class="head-text">{{ sticker.manufacturer }}</span>

      <!-- Legenda material: kotak (diwarnai di mode A4, hitam-putih di thermal) berisi simbol, plus nama warna sebagai teks -->
      <span v-if="hasLegend" class="legend">
        <span v-if="showLegendBox" class="legend-box" :style="legendBoxStyle">
          <span v-if="symbolHtml" class="legend-sym" v-html="symbolHtml"></span>
        </span>
        <span v-if="sticker.paperColorName" class="legend-name">{{ sticker.paperColorName }}</span>
      </span>
    </div>

    <!-- ===== BAR: barcode selebar label (Code 128 berisi 24 karakter = 244 modul, butuh lebar ±70 mm) ===== -->
    <template v-if="kind === 'BAR'">
      <div class="bar-strip">
        <div class="bar-img" v-html="svg"></div>
        <div class="code-text">{{ codeText }}</div>
      </div>

      <div class="lbl-body">
        <div class="bar-ids">
          <div class="id-cell">
            <span class="k">Lot No.</span>
            <span class="v lot">{{ sticker.lotNo }}</span>
          </div>
          <div class="id-cell">
            <span class="k">Material Code</span>
            <span class="v">{{ sticker.materialCode }}</span>
          </div>
        </div>

        <div class="bar-fields">
          <div v-for="f in fields" :key="f.k" class="lbl-field">
            <span class="k">{{ f.k }}</span>
            <span class="v">{{ f.v }}</span>
          </div>
        </div>
      </div>
    </template>

    <!-- ===== QR: kode kecil di kiri (25 modul, aman di semua resolusi), data produk di kanan ===== -->
    <div v-else class="lbl-body">
      <div class="qr-left">
        <div class="qr-code">
          <div class="qr-img" v-html="svg"></div>
          <div class="code-text qr-text">{{ codeText }}</div>
        </div>
        <div class="qr-ids">
          <div class="id-cell">
            <span class="k">Lot No.</span>
            <span class="v lot">{{ sticker.lotNo }}</span>
          </div>
          <div class="id-cell">
            <span class="k">Material Code</span>
            <span class="v">{{ sticker.materialCode }}</span>
          </div>
        </div>
      </div>

      <div class="qr-right">
        <div v-for="f in fields" :key="f.k" class="lbl-field">
          <span class="k">{{ f.k }}</span>
          <span class="v">{{ f.v }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { buildCodeText, renderCodeSvg } from "~/composable/useLabelCode";
import { symbolMarkup } from "~/composable/labelSymbols";
import type { LabelCodeKind, PrintMode, StickerView } from "~/types/labelTypes";

/**
 * Satu label stiker. Seluruh ukuran dalam satuan em yang diturunkan dari lebar label,
 * jadi tata letak ikut membesar/mengecil saat ukuran label (mm) diubah.
 */
const props = withDefaults(
  defineProps<{
    sticker: StickerView;
    kind: LabelCodeKind;
    /** THERMAL = legenda hitam-putih (simbol); A4 = kotak legenda diwarnai sesuai warna material. */
    mode?: PrintMode;
    /** true = label hasil cetak ulang: diberi pita REPRINT. */
    reprint?: boolean;
    widthMm: number;
    heightMm: number;
  }>(),
  { mode: "THERMAL", reprint: false },
);

/* ---------- Legenda (snapshot saat cetak; stiker lama tanpa legenda tidak menampilkannya) ---------- */
const hasLegend = computed(() => !!(props.sticker.paperColorName || props.sticker.paperSymbol));
const useColor = computed(() => props.mode === "A4" && !!props.sticker.paperColor);
/** Simbol digambar langsung sebagai SVG (tanpa komponen terpisah); kosong bila material belum punya simbol. */
const symbolHtml = computed(() => symbolMarkup(props.sticker.paperSymbol));
const showLegendBox = computed(() => useColor.value || !!symbolHtml.value);

/** Warna simbol di atas latar berwarna: hitam atau putih, mana yang lebih terbaca. */
const contrastOn = (hex: string) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "#000";
  const n = parseInt(m[1]!, 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.6 ? "#000" : "#fff";
};
const legendBoxStyle = computed(() => (useColor.value ? { backgroundColor: props.sticker.paperColor as string, color: contrastOn(props.sticker.paperColor as string) } : { color: "#000" }));

const codeText = computed(() => buildCodeText(props.sticker.materialCode, props.sticker.lotNo));
const svg = computed(() => renderCodeSvg(props.kind, codeText.value));

/** Angka tanpa pemisah ribuan, maksimal 2 desimal: 6.44, 3500. */
const fmt = (n: number) => Number(n).toLocaleString("en-US", { maximumFractionDigits: 2, useGrouping: false });
const orDash = (n: number | null) => (n === null || n === undefined ? "-" : String(n));

const fields = computed(() => [
  { k: "Product Name", v: props.sticker.productName },
  { k: "Spec", v: props.sticker.spec },
  { k: "Weight", v: `${fmt(props.sticker.weight)} kg x 1 ${props.sticker.unit}` },
  { k: "Length", v: `${fmt(props.sticker.length)} m x 1 ${props.sticker.unit}` },
  { k: "Hole", v: orDash(props.sticker.hole) },
  { k: "Addition", v: orDash(props.sticker.addition) },
  { k: "PIC", v: props.sticker.picName },
]);
</script>

<style scoped>
.lbl {
  width: var(--w);
  height: var(--h);
  font-size: calc(var(--w) * 0.032);
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  background: #fff;
  color: #000;
  border: 0.15em solid #000;
  font-family: Arial, Helvetica, sans-serif;
  line-height: 1.15;
  overflow: hidden;
}
.reprint-bar {
  flex: none;
  background: #000;
  color: #fff;
  text-align: center;
  font-size: 0.9em;
  font-weight: 900;
  letter-spacing: 0.3em;
  line-height: 1.1;
  padding: 0.18em 0;
  /* Cetak latar hitam apa adanya (browser biasanya menghilangkannya) */
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.lbl-head {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.6em;
  font-weight: 700;
  font-size: 1.05em;
  padding: 0.35em 0.5em;
  border-bottom: 0.12em solid #000;
}
.head-text {
  flex: 1;
  min-width: 0;
  text-align: center;
}
.legend {
  flex: none;
  display: flex;
  align-items: center;
  gap: 0.3em;
  font-size: 0.8em;
}
.legend-box {
  width: 1.7em;
  height: 1.7em;
  box-sizing: border-box;
  border: 0.1em solid #000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  /* Cetak warna latar apa adanya (browser biasanya menghilangkannya) */
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.legend-sym {
  display: flex;
  align-items: center;
  justify-content: center;
}
.lbl .legend-box :deep(svg) {
  width: 1.25em;
  height: 1.25em;
}
.legend-name {
  white-space: nowrap;
}
.lbl-body {
  flex: 1;
  min-height: 0;
  display: flex;
}
.k {
  font-size: 0.75em;
  color: #444;
}
.v {
  font-weight: 700;
  font-size: 1.05em;
  word-break: break-word;
}
.v.lot {
  font-size: 1em;
}
.code-text {
  font-weight: 700;
  font-size: 0.95em;
  text-align: center;
  word-break: break-all;
}
.id-cell {
  display: flex;
  flex-direction: column;
  gap: 0.15em;
  padding: 0.4em 0.5em;
}
.lbl-field {
  display: flex;
  flex-direction: column;
}
.lbl :deep(svg) {
  display: block;
  width: 100%;
  height: 100%;
}

/* ---------- BAR ---------- */
.bar-strip {
  flex: 0 0 36%;
  min-height: 0;
  /* Margin kiri-kanan 0.8em = quiet zone barcode; sisanya dipakai penuh untuk barcode */
  padding: 0.5em 0.8em 0.3em;
  display: flex;
  flex-direction: column;
  gap: 0.25em;
  border-bottom: 0.12em solid #000;
}
.bar-img {
  flex: 1;
  min-height: 0;
}
.bar-ids {
  width: 36%;
  display: flex;
  flex-direction: column;
  justify-content: space-around;
  border-right: 0.12em solid #000;
}
.bar-fields {
  flex: 1;
  min-width: 0;
  padding: 0.35em 0.6em;
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-content: space-between;
  column-gap: 0.6em;
  row-gap: 0.2em;
}

/* ---------- QR ---------- */
.qr-left {
  width: 62%;
  display: flex;
  flex-direction: column;
  border-right: 0.12em solid #000;
}
.qr-code {
  flex: 1;
  min-height: 0;
  padding: 0.6em;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.35em;
}
.qr-img {
  flex: 1 1 0;
  min-height: 0;
  aspect-ratio: 1 / 1;
  max-width: 100%;
}
.qr-text {
  flex: none;
  text-align: center;
  font-size: 0.9em;
}
.qr-ids {
  display: flex;
  border-top: 0.12em solid #000;
}
.qr-ids .id-cell {
  flex: 1;
}
.qr-ids .id-cell + .id-cell {
  border-left: 0.12em solid #000;
}
.qr-right {
  flex: 1;
  min-width: 0;
  padding: 0.4em 0.6em;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
</style>
