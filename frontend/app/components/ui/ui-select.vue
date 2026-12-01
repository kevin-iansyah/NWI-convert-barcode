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
        <div v-if="open" ref="panelRef" :style="panelStyle" class="fixed z-[1000] bg-white border border-slate-200 rounded-xl shadow-lg shadow-slate-200/60 overflow-hidden max-h-60 overflow-y-auto overscroll-contain scrollbar-thin py-1">
          <button v-for="opt in options" :key="String(opt.value)" type="button" @click="select(opt)" class="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-xs text-left font-semibold transition-colors" :class="isSelected(opt) ? selectedItemClass : 'text-slate-700 hover:bg-slate-50'">
            <span class="truncate">{{ opt.label }}</span>
            <Check v-if="isSelected(opt)" class="w-4 h-4 shrink-0" />
          </button>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, nextTick, onMounted, onUnmounted } from "vue";
import { ChevronDown, Check } from "@lucide/vue";

type SelectOption = { label: string; value: string | number };

const modelValue = defineModel<string | number | null>();

const props = withDefaults(
  defineProps<{
    options: SelectOption[];
    variant?: "emerald" | "indigo" | "brand-red" | "brand-orange" | "brand-yellow" | "brand-navy" | "brand-blue" | "brand-indigo" | "brand-skyblue";
    placeholder?: string;
    disabled?: boolean;
    class?: string;
  }>(),
  {
    variant: "brand-navy",
    disabled: false,
  },
);

const open = ref(false);
const triggerRef = ref<HTMLElement | null>(null);
const panelRef = ref<HTMLElement | null>(null);
const panelStyle = ref<Record<string, string>>({});

const selectedOption = computed(() => props.options.find((o) => o.value === modelValue.value) ?? null);

const isSelected = (opt: SelectOption) => opt.value === modelValue.value;

const select = (opt: SelectOption) => {
  modelValue.value = opt.value;
  open.value = false;
};

const variantMap: Record<string, { focus: string; ring: string; selectedItem: string }> = {
  emerald: {
    focus: "focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100",
    ring: "border-emerald-500 ring-2 ring-emerald-100",
    selectedItem: "bg-emerald-50 text-emerald-700 font-semibold",
  },
  indigo: {
    focus: "focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100",
    ring: "border-indigo-500 ring-2 ring-indigo-100",
    selectedItem: "bg-indigo-50 text-indigo-700 font-semibold",
  },
  "brand-red": {
    focus: "focus:border-brand-red-500 focus:ring-2 focus:ring-brand-red-100",
    ring: "border-brand-red-500 ring-2 ring-brand-red-100",
    selectedItem: "bg-brand-red-50 text-brand-red-700 font-semibold",
  },
  "brand-orange": {
    focus: "focus:border-brand-orange-500 focus:ring-2 focus:ring-brand-orange-100",
    ring: "border-brand-orange-500 ring-2 ring-brand-orange-100",
    selectedItem: "bg-brand-orange-50 text-brand-orange-700 font-semibold",
  },
  "brand-yellow": {
    focus: "focus:border-brand-yellow-500 focus:ring-2 focus:ring-brand-yellow-100",
    ring: "border-brand-yellow-500 ring-2 ring-brand-yellow-100",
    selectedItem: "bg-brand-yellow-50 text-brand-yellow-800 font-semibold",
  },
  "brand-navy": {
    focus: "focus:border-brand-navy-500 focus:ring-2 focus:ring-brand-navy-100",
    ring: "border-brand-navy-500 ring-2 ring-brand-navy-100",
    selectedItem: "bg-brand-navy-50 text-brand-navy-700 font-semibold",
  },
  "brand-blue": {
    focus: "focus:border-brand-blue-500 focus:ring-2 focus:ring-brand-blue-100",
    ring: "border-brand-blue-500 ring-2 ring-brand-blue-100",
    selectedItem: "bg-brand-blue-50 text-brand-blue-700 font-semibold",
  },
  "brand-indigo": {
    focus: "focus:border-brand-indigo-500 focus:ring-2 focus:ring-brand-indigo-100",
    ring: "border-brand-indigo-500 ring-2 ring-brand-indigo-100",
    selectedItem: "bg-brand-indigo-50 text-brand-indigo-700 font-semibold",
  },
  "brand-skyblue": {
    focus: "focus:border-brand-skyblue-500 focus:ring-2 focus:ring-brand-skyblue-100",
    ring: "border-brand-skyblue-500 ring-2 ring-brand-skyblue-100",
    selectedItem: "bg-brand-skyblue-100 text-brand-skyblue-800 font-semibold",
  },
};

const selectedItemClass = computed(() => variantMap[props.variant]!.selectedItem);

const finalTriggerClass = computed(() =>
  cn(
    "flex items-center justify-between gap-2 w-full rounded-xl font-semibold border border-slate-200 px-3 py-2.5 bg-white text-slate-700 text-xs outline-none transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed",
    variantMap[props.variant]!.focus,
    open.value ? variantMap[props.variant]!.ring : "",
    props.class,
  ),
);

const updatePosition = () => {
  if (!triggerRef.value) return;
  const rect = triggerRef.value.getBoundingClientRect();
  const spaceBelow = window.innerHeight - rect.bottom;
  const panelMaxHeight = 240;

  const openUpward = spaceBelow < panelMaxHeight + 12 && rect.top > panelMaxHeight + 12;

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
    nextTick(updatePosition);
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
