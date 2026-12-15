<template>
  <Teleport to="body">
    <Transition enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0" leave-active-class="transition duration-150 ease-in" leave-to-class="opacity-0">
      <div v-if="modelValue" class="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm" @click.self="close">
        <div class="bg-white rounded-3xl p-4 md:p-6 max-w-lg w-full shadow-2xl border border-slate-100 space-y-4 max-h-[92vh] overflow-y-auto">
          <div class="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-rose-600 flex items-center justify-center text-white shrink-0">
                <Ban class="w-4 h-4" />
              </div>
              <div class="min-w-0">
                <h3 class="text-sm font-black text-slate-800 truncate">Batalkan Packing List</h3>
                <p class="text-[11px] text-slate-400 font-semibold font-mono truncate">{{ listNo }}</p>
              </div>
            </div>
            <button type="button" class="shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors" @click="close">
              <X class="w-4 h-4" />
            </button>
          </div>

          <p class="text-xs font-medium text-slate-600">
            Semua bal dilepas dan kembali <strong>bebas di gudang</strong>
            <template v-if="isFinal">; roll yang berstatus Dikirim kembali menjadi Di Gudang</template>.
            Packing list tetap tercatat sebagai dibatalkan. Alasan wajib diisi.
          </p>

          <form-group label="Alasan">
            <ui-textarea v-model="reason" placeholder="Contoh: salah pilih bal / pengiriman dibatalkan" class="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-medium text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-navy/20"></ui-textarea>
          </form-group>

          <div class="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
            <ui-button variant="slate" tone="soft" :disabled="loading" @click="close">Kembali</ui-button>
            <ui-button variant="rose" :class="!reason.trim() || loading ? 'opacity-60 pointer-events-none' : ''" :disabled="!reason.trim() || loading" @click="emit('confirm', reason.trim())">
              {{ loading ? "Memproses..." : "Batalkan Packing List" }}
            </ui-button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { Ban, X } from "@lucide/vue";

const props = defineProps<{
  modelValue: boolean;
  listNo: string;
  /** true = packing list sudah final (roll berstatus Dikirim akan dikembalikan). */
  isFinal?: boolean;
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
