<template>
  <Teleport to="body">
    <Transition enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0" leave-active-class="transition duration-150 ease-in" leave-to-class="opacity-0">
      <div v-if="modelValue" class="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm" @click.self="cancel">
        <Transition appear enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0 scale-95" leave-active-class="transition duration-150 ease-in" leave-to-class="opacity-0 scale-95">
          <div v-if="modelValue" class="bg-white rounded-3xl p-4 max-w-md w-full shadow-2xl border border-slate-100 space-y-4" role="dialog" aria-modal="true">
            <div class="flex items-start gap-4">
              <div class="w-10 h-10 rounded-xl bg-gradient-to-br flex items-center justify-center text-white shrink-0" :class="iconBg">
                <TriangleAlert class="w-4 h-4" />
              </div>
              <div class="min-w-0">
                <h3 class="text-sm font-black text-slate-800 tracking-tight">{{ title }}</h3>
                <div class="text-xs text-slate-500 font-medium mt-1 leading-relaxed whitespace-pre-line">
                  <slot>{{ description }}</slot>
                </div>
              </div>
            </div>

            <div class="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
              <ui-button @click="cancel" :disabled="loading" variant="slate">
                {{ cancelLabel }}
              </ui-button>
              <ui-button @click="confirm" :disabled="loading" :variant="variant">
                <Loader2 v-if="loading" class="w-3.5 h-3.5 animate-spin shrink-0" />
                <span>{{ loading ? loadingLabel : confirmLabel }}</span>
              </ui-button>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, watch, onBeforeUnmount } from "vue";
import { TriangleAlert, Loader2 } from "@lucide/vue";

const modelValue = defineModel<boolean>({ default: false });

const props = withDefaults(
  defineProps<{
    title: string;
    description?: string;
    /** Warna ikon + tombol konfirmasi */
    variant?: "brand-red" | "brand-orange" | "blue";
    loading?: boolean;
    confirmLabel?: string;
    loadingLabel?: string;
    cancelLabel?: string;
  }>(),
  {
    description: "",
    variant: "brand-red",
    loading: false,
    confirmLabel: "Ya",
    loadingLabel: "Memproses...",
    cancelLabel: "Batal",
  },
);

const emit = defineEmits<{
  (e: "confirm"): void;
  (e: "cancel"): void;
}>();

const iconBg = computed(() => {
  if (props.variant === "brand-orange") return "from-brand-orange to-orange-600";
  if (props.variant === "blue") return "from-brand-blue to-blue-600";
  return "from-brand-red to-red-600";
});

const cancel = () => {
  if (!modelValue.value || props.loading) return;
  modelValue.value = false;
  emit("cancel");
};

const confirm = () => emit("confirm");

// Esc = batal (hanya aktif saat dialog terbuka)
function onKeydown(e: KeyboardEvent) {
  if (e.key === "Escape") cancel();
}
// `window` tidak ada saat render di server (SSR), jadi semua akses dijaga dulu
watch(
  modelValue,
  (open) => {
    if (typeof window === "undefined") return;
    if (open) window.addEventListener("keydown", onKeydown);
    else window.removeEventListener("keydown", onKeydown);
  },
  { immediate: true },
);
onBeforeUnmount(() => {
  if (typeof window !== "undefined") window.removeEventListener("keydown", onKeydown);
});
</script>
