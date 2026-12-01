<template>
  <div class="space-y-2">
    <div class="flex flex-wrap items-end gap-x-6 gap-y-3">
      <div>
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
          <ui-input v-model="config.widthMm" type="number" min="20" max="300" aria-label="Lebar label (mm)" @change="normalize" />
          <span class="text-xs font-bold text-slate-400">x</span>
          <ui-input v-model="config.heightMm" type="number" min="15" max="300" aria-label="Tinggi label (mm)" @change="normalize" />
        </div>
      </div>
    </div>
    <ui-alert v-if="barTooNarrow" variant="amber" :icon="Info" description="Label terlalu sempit untuk Code 128 (isi 24 karakter butuh lebar barcode &ge; ~70 mm di printer 203 dpi, &ge; ~50 mm di 300 dpi). Perlebar label, pilih QR Code, atau pakai printer 300 dpi." />
    <ui-alert variant="blue" :icon="Info" description="Ukuran sementara untuk demo; sesuaikan dengan kertas dan printer yang dipakai." />
  </div>
</template>

<script setup lang="ts">
import { Info } from "@lucide/vue";
import { computed } from "vue";
import { sanitizeLabelConfig, useLabelConfig } from "~/composable/useLabelConfig";

const { config } = useLabelConfig();

/** Lebar barcode Code 128 ≈ 92% lebar label (sisanya border dan quiet zone). Di bawah ±75 mm label terlalu sempit untuk printer 203 dpi. */
const BAR_MIN_LABEL_WIDTH_MM = 75;
const barTooNarrow = computed(() => config.value.kind === "BAR" && Number(config.value.widthMm) < BAR_MIN_LABEL_WIDTH_MM);

const kinds = [
  { label: "Bar (Code 128)", value: "BAR" as const },
  { label: "QR Code", value: "QR" as const },
];

/** Rapikan angka ukuran (rentang dan nilai kosong) setelah selesai mengetik. */
const normalize = () => {
  config.value = sanitizeLabelConfig(config.value);
};
</script>
