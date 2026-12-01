<template>
  <Teleport to="body">
    <Transition enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0" leave-active-class="transition duration-150 ease-in" leave-to-class="opacity-0">
      <div v-if="modelValue && sticker" class="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm" @click.self="close">
        <div class="bg-white rounded-3xl p-4 md:p-6 max-w-lg w-full shadow-2xl border border-slate-100 space-y-4 max-h-[92vh] overflow-y-auto">
          <div class="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-10 h-10 rounded-xl bg-gradient-to-br flex items-center justify-center text-white shrink-0" :class="mode === 'reprint' ? 'from-brand-blue to-blue-600' : 'from-rose-500 to-rose-600'">
                <component :is="mode === 'reprint' ? Printer : Ban" class="w-4 h-4" />
              </div>
              <div class="min-w-0">
                <h3 class="text-sm font-black text-slate-800 truncate">{{ mode === "reprint" ? "Cetak Ulang Stiker" : "Void Stiker" }}</h3>
                <p class="text-[11px] text-slate-400 font-semibold font-mono truncate">{{ sticker.lotNo }}</p>
              </div>
            </div>
            <button type="button" class="shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors" @click="close">
              <X class="w-4 h-4" />
            </button>
          </div>

          <p class="text-xs font-medium text-slate-600">
            <template v-if="mode === 'reprint'">Stiker dicetak ulang dengan <strong>Lot No. yang sama</strong>. Alasan wajib diisi dan tercatat di riwayat.</template>
            <template v-else>Stiker ditandai <strong>batal (void)</strong> dan tidak bisa dicetak ulang. Lot No. tidak dihapus agar penomoran tetap bisa diaudit.</template>
          </p>

          <form-group label="Alasan">
            <ui-textarea v-model="reason" placeholder="Contoh: label rusak / salah cetak" class="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-medium text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-navy/20"></ui-textarea>
          </form-group>

          <label-print-settings v-if="mode === 'reprint'" />

          <div class="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
            <ui-button variant="slate" tone="soft" :disabled="loading" @click="close">Batal</ui-button>
            <ui-button :variant="mode === 'reprint' ? 'brand-navy' : 'rose'" :class="!reason.trim() || loading ? 'opacity-60 pointer-events-none' : ''" :disabled="!reason.trim() || loading" @click="emit('confirm', reason.trim())">
              {{ loading ? "Memproses..." : mode === "reprint" ? "Cetak Ulang" : "Void Stiker" }}
            </ui-button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { Ban, Printer, X } from "@lucide/vue";
import type { StickerRow } from "~/types/labelTypes";

const props = defineProps<{
  modelValue: boolean;
  mode: "reprint" | "void";
  sticker: StickerRow | null;
  loading?: boolean;
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: boolean): void;
  (e: "confirm", reason: string): void;
}>();

const reason = ref("");

// Kosongkan alasan setiap kali modal dibuka
watch(
  () => props.modelValue,
  (open) => {
    if (open) reason.value = "";
  },
);

const close = () => {
  if (!props.loading) emit("update:modelValue", false);
};
</script>
