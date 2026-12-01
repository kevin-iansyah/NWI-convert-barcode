<template>
  <div class="lbl" :class="kind === 'QR' ? 'is-qr' : 'is-bar'" :style="{ '--w': widthMm + 'mm', '--h': heightMm + 'mm' }">
    <div class="lbl-head">{{ sticker.manufacturer }}</div>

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
import type { LabelCodeKind, StickerView } from "~/types/labelTypes";

/**
 * Satu label stiker. Seluruh ukuran dalam satuan em yang diturunkan dari lebar label,
 * jadi tata letak ikut membesar/mengecil saat ukuran label (mm) diubah.
 */
const props = defineProps<{
  sticker: StickerView;
  kind: LabelCodeKind;
  widthMm: number;
  heightMm: number;
}>();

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
.lbl-head {
  text-align: center;
  font-weight: 700;
  font-size: 1.05em;
  padding: 0.35em 0.5em;
  border-bottom: 0.12em solid #000;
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
