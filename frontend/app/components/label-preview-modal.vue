<template>
  <Teleport to="body">
    <Transition enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0" leave-active-class="transition duration-150 ease-in" leave-to-class="opacity-0">
      <div v-if="modelValue && sticker" class="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm" @click.self="close">
        <div class="bg-white rounded-3xl p-4 md:p-6 max-w-2xl w-full shadow-2xl border border-slate-100 space-y-4 max-h-[92vh] overflow-y-auto">
          <div class="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-blue to-blue-600 flex items-center justify-center text-white shrink-0">
                <Eye class="w-4 h-4" />
              </div>
              <div class="min-w-0">
                <h3 class="text-sm font-black text-slate-800 truncate">Preview Stiker</h3>
                <p class="text-[11px] text-slate-400 font-semibold font-mono truncate">{{ sticker.lotNo }}</p>
              </div>
            </div>
            <button type="button" class="shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors" @click="close">
              <X class="w-4 h-4" />
            </button>
          </div>

          <!-- Pilih mode preview (disembunyikan selama Barcode tidak dipakai) -->
          <div v-if="SHOW_BAR_OPTION" class="inline-flex rounded-xl border border-slate-200 overflow-hidden">
            <button v-for="k in kinds" :key="k.value" type="button" class="px-4 py-2.5 text-xs font-bold transition-colors" :class="previewKind === k.value ? 'bg-brand-navy text-white' : 'bg-white text-slate-500 hover:bg-slate-50'" @click="previewKind = k.value">
              {{ k.label }}
            </button>
          </div>

          <!-- Area preview: bisa di-scroll bila ukuran label (mm) lebih lebar dari modal -->
          <div class="overflow-auto rounded-2xl bg-slate-100 p-4 flex justify-center">
            <div class="shadow-md shrink-0">
              <label-sticker :key="previewKind" :sticker="sticker" :kind="previewKind" :mode="mode" :width-mm="widthMm" :height-mm="heightMm" />
            </div>
          </div>

          <p class="text-[11px] font-medium text-slate-500">
            {{ mode === "A4" ? "Kertas A4" : "Thermal" }} &bull; Ukuran {{ widthMm }} × {{ heightMm }} mm<template v-if="SHOW_BAR_OPTION"> &bull; Mode preview: {{ previewKind === "BAR" ? "Barcode" : "QR" }}</template>
            <span v-if="SHOW_BAR_OPTION && previewKind !== kind" class="text-amber-600">(berbeda dari pengaturan cetak saat ini)</span>
          </p>

          <div class="flex items-center justify-end pt-4 border-t border-slate-100">
            <ui-button variant="slate" tone="soft" @click="close">Tutup</ui-button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { Eye, X } from "@lucide/vue";
import { SHOW_BAR_OPTION } from "~/composable/useLabelConfig";
import type { LabelCodeKind, PrintMode, StickerView } from "~/types/labelTypes";

const props = defineProps<{
  modelValue: boolean;
  sticker: StickerView | null;
  kind: LabelCodeKind;
  mode?: PrintMode;
  widthMm: number;
  heightMm: number;
}>();

const emit = defineEmits<{ (e: "update:modelValue", value: boolean): void }>();

const kinds: { label: string; value: LabelCodeKind }[] = [
  { label: "Barcode", value: "BAR" },
  { label: "QR", value: "QR" },
];

const previewKind = ref<LabelCodeKind>(props.kind);

// Setiap modal dibuka, mulai dari mode yang sedang dipakai di pengaturan cetak
watch(
  () => props.modelValue,
  (open) => {
    if (open) previewKind.value = props.kind;
  },
);

const close = () => emit("update:modelValue", false);
</script>