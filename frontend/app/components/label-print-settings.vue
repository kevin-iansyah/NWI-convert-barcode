<template>
  <div class="space-y-2">
    <div class="flex flex-wrap items-end gap-x-6 gap-y-3">
      <div>
        <ui-label>Cetak ke</ui-label>
        <div class="inline-flex rounded-xl border border-slate-200 overflow-hidden">
          <button v-for="m in modes" :key="m.value" type="button" class="px-4 py-2.5 text-xs font-bold transition-colors" :class="config.mode === m.value ? 'bg-brand-navy text-white' : 'bg-white text-slate-500 hover:bg-slate-50'" @click="config.mode = m.value">
            {{ m.label }}
          </button>
        </div>
      </div>

      <div v-if="SHOW_BAR_OPTION">
        <ui-label>Jenis Kode</ui-label>
        <div class="inline-flex rounded-xl border border-slate-200 overflow-hidden">
          <button v-for="k in kinds" :key="k.value" type="button" class="px-4 py-2.5 text-xs font-bold transition-colors" :class="config.kind === k.value ? 'bg-brand-navy text-white' : 'bg-white text-slate-500 hover:bg-slate-50'" @click="config.kind = k.value">
            {{ k.label }}
          </button>
        </div>
      </div>

      <div>
        <ui-label>Ukuran Label (mm)</ui-label>
        <div class="flex items-center gap-2">
          <ui-input v-model="widthMm" type="number" min="20" :max="config.mode === 'A4' ? 200 : 300" aria-label="Lebar label (mm)" @change="normalize" />
          <span class="text-xs font-bold text-slate-400">x</span>
          <ui-input v-model="heightMm" type="number" min="15" :max="config.mode === 'A4' ? 280 : 300" aria-label="Tinggi label (mm)" @change="normalize" />
        </div>
      </div>

      <div v-if="config.mode === 'A4'">
        <ui-label>Orientasi Kertas</ui-label>
        <div class="inline-flex rounded-xl border border-slate-200 overflow-hidden">
          <button v-for="o in orientations" :key="o.value" type="button" class="px-3 py-2.5 text-xs font-bold transition-colors" :class="config.orientation === o.value ? 'bg-brand-navy text-white' : 'bg-white text-slate-500 hover:bg-slate-50'" @click="config.orientation = o.value">
            {{ o.label }}
          </button>
        </div>
      </div>
    </div>

    <ui-alert v-if="barTooNarrow" variant="amber" :icon="Info" description="Label terlalu sempit untuk Code 128 (isi 24 karakter butuh lebar barcode &ge; ~70 mm di printer 203 dpi, &ge; ~50 mm di 300 dpi). Perlebar label, pilih QR Code, atau pakai printer 300 dpi." />

    <template v-if="config.mode === 'A4'">
      <ui-alert v-if="!layout.fits" variant="amber" :icon="Info" description="Ukuran label lebih besar dari area cetak A4, sehingga akan terpotong. Perkecil ukuran label." />
      <ui-alert variant="blue" :icon="Info">
        <template #description>
          Muat <strong>{{ layout.perPage }} stiker per lembar</strong> ({{ layout.cols }} &times; {{ layout.rows }}, {{ layout.orientation === "LANDSCAPE" ? "landscape" : "portrait" }}). Cetak dengan skala <strong>100%</strong> (bukan "Fit to page") di kertas A4 biasa, lalu gunting mengikuti garis tepi stiker.
        </template>
      </ui-alert>
    </template>
    <ui-alert v-else variant="blue" :icon="Info" description="Ukuran sementara untuk demo; sesuaikan dengan kertas dan printer yang dipakai." />
  </div>
</template>

<script setup lang="ts">
import { Info } from "@lucide/vue";
import { computed } from "vue";
import { SHOW_BAR_OPTION, computeA4Layout, sanitizeLabelConfig, useLabelConfig } from "~/composable/useLabelConfig";

const { config, size } = useLabelConfig();

/** Ukuran label mengikuti mode yang dipilih (thermal dan A4 disimpan terpisah). */
const widthMm = computed({
  get: () => size.value.widthMm,
  set: (v) => {
    if (config.value.mode === "A4") config.value.a4WidthMm = v as number;
    else config.value.thermalWidthMm = v as number;
  },
});
const heightMm = computed({
  get: () => size.value.heightMm,
  set: (v) => {
    if (config.value.mode === "A4") config.value.a4HeightMm = v as number;
    else config.value.thermalHeightMm = v as number;
  },
});

/** Lebar barcode Code 128 ≈ 92% lebar label (sisanya border dan quiet zone). Di bawah ±75 mm label terlalu sempit untuk printer 203 dpi. */
const BAR_MIN_LABEL_WIDTH_MM = 75;
const barTooNarrow = computed(() => config.value.kind === "BAR" && Number(size.value.widthMm) < BAR_MIN_LABEL_WIDTH_MM);

const layout = computed(() => computeA4Layout(Number(size.value.widthMm), Number(size.value.heightMm), config.value.orientation));

const modes = [
  { label: "Printer Thermal", value: "THERMAL" as const },
  { label: "Kertas A4", value: "A4" as const },
];

const kinds = [
  { label: "Bar (Code 128)", value: "BAR" as const },
  { label: "QR Code", value: "QR" as const },
];

const orientations = [
  { label: "Otomatis", value: "AUTO" as const },
  { label: "Portrait", value: "PORTRAIT" as const },
  { label: "Landscape", value: "LANDSCAPE" as const },
];

/** Rapikan angka ukuran (rentang dan nilai kosong) setelah selesai mengetik. */
const normalize = () => {
  config.value = sanitizeLabelConfig(config.value);
};
</script>