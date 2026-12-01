<template>
  <div class="relative">
    <button ref="triggerRef" type="button" @click="toggleOpen" :disabled="disabled" :class="finalTriggerClass">
      <span class="truncate" :class="!selectedOption ? 'text-slate-400 font-semibold' : ''">
        {{ selectedOption ? selectedOption.label : placeholder || "Pilih..." }}
      </span>
      <ChevronDown class="w-4 h-4 shrink-0 text-slate-400 transition-transform duration-200" :class="{ 'rotate-180': open }" />
    </button>

    <Teleport to="body">
      <Transition enter-active-class="transition duration-150 ease-out" enter-from-class="opacity-0 -translate-y-1" leave-active-class="transition duration-100 ease-in" leave-to-class="opacity-0">
        <div v-if="open" ref="panelRef" :style="panelStyle" class="fixed z-[1000] bg-white border border-slate-200 rounded-xl shadow-lg shadow-slate-200/60 overflow-hidden flex flex-col">
          <!-- Search -->
          <div class="p-2 border-b border-slate-100 shrink-0">
            <div class="relative">
              <Search class="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
              <input
                ref="searchRef"
                v-model="query"
                type="text"
                :placeholder="searchPlaceholder"
                class="w-full rounded-lg border border-slate-200 pl-8 pr-2 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-brand-blue-500 focus:ring-2 focus:ring-brand-blue-100"
                @keydown.esc.stop="open = false"
                @keydown.enter.prevent="pickFirst"
              />
            </div>
          </div>

          <!-- Options -->
          <div class="max-h-56 overflow-y-auto overscroll-contain scrollbar-thin py-1">
            <p v-if="!filteredOptions.length" class="px-3 py-3 text-xs text-slate-400 text-center">Tidak ketemu.</p>
            <button
              v-for="opt in filteredOptions"
              :key="String(opt.value)"
              type="button"
              @click="select(opt)"
              class="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-xs text-left font-semibold transition-colors"
              :class="isSelected(opt) ? 'bg-brand-blue-50 text-brand-blue-700' : 'text-slate-700 hover:bg-slate-50'"
            >
              <span class="truncate">{{ opt.label }}</span>
              <Check v-if="isSelected(opt)" class="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, nextTick, onMounted, onUnmounted } from "vue";
import { ChevronDown, Check, Search } from "@lucide/vue";

/**
 * Select dengan kotak pencarian di dalam panel (untuk daftar panjang).
 * API sama dengan ui-select; tambahan: `searchPlaceholder`. Pencarian tanpa membedakan huruf besar/kecil.
 */
type SelectOption = { label: string; value: string | number };

const modelValue = defineModel<string | number | null>();

const props = withDefaults(
  defineProps<{
    options: SelectOption[];
    placeholder?: string;
    searchPlaceholder?: string;
    disabled?: boolean;
    class?: string;
  }>(),
  {
    searchPlaceholder: "Cari…",
    disabled: false,
  },
);

const PANEL_HEIGHT = 300;

const open = ref(false);
const query = ref("");
const triggerRef = ref<HTMLElement | null>(null);
const panelRef = ref<HTMLElement | null>(null);
const searchRef = ref<HTMLInputElement | null>(null);
const panelStyle = ref<Record<string, string>>({});

const selectedOption = computed(() => props.options.find((o) => o.value === modelValue.value) ?? null);
const isSelected = (opt: SelectOption) => opt.value === modelValue.value;

const filteredOptions = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return props.options;
  return props.options.filter((o) => o.label.toLowerCase().includes(q));
});

const select = (opt: SelectOption) => {
  modelValue.value = opt.value;
  open.value = false;
};
const pickFirst = () => {
  const [first] = filteredOptions.value;
  if (first) select(first);
};

const finalTriggerClass = computed(() =>
  cn(
    "flex items-center justify-between gap-2 w-full rounded-xl font-semibold border border-slate-200 px-3 py-2.5 bg-white text-slate-700 text-xs outline-none transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus:border-brand-blue-500 focus:ring-2 focus:ring-brand-blue-100",
    open.value ? "border-brand-blue-500 ring-2 ring-brand-blue-100" : "",
    props.class,
  ),
);

const updatePosition = () => {
  if (!triggerRef.value) return;
  const rect = triggerRef.value.getBoundingClientRect();
  const spaceBelow = window.innerHeight - rect.bottom;
  const openUpward = spaceBelow < PANEL_HEIGHT + 12 && rect.top > PANEL_HEIGHT + 12;
  panelStyle.value = {
    left: `${rect.left}px`,
    width: `${rect.width}px`,
    ...(openUpward ? { bottom: `${window.innerHeight - rect.top + 6}px` } : { top: `${rect.bottom + 6}px` }),
  };
};

const toggleOpen = () => {
  if (props.disabled) return;
  open.value = !open.value;
  if (open.value) {
    query.value = "";
    nextTick(() => {
      updatePosition();
      searchRef.value?.focus();
    });
  }
};

const handleClickOutside = (e: MouseEvent) => {
  const target = e.target as Node;
  if (triggerRef.value?.contains(target)) return;
  if (panelRef.value?.contains(target)) return;
  open.value = false;
};

const handleScrollOrResize = (e: Event) => {
  if (!open.value) return;
  const target = e.target as Node | null;
  if (target && panelRef.value?.contains(target)) return;
  open.value = false;
};

onMounted(() => {
  document.addEventListener("mousedown", handleClickOutside);
  window.addEventListener("scroll", handleScrollOrResize, true);
  window.addEventListener("resize", handleScrollOrResize);
});

onUnmounted(() => {
  document.removeEventListener("mousedown", handleClickOutside);
  window.removeEventListener("scroll", handleScrollOrResize, true);
  window.removeEventListener("resize", handleScrollOrResize);
});
</script>
