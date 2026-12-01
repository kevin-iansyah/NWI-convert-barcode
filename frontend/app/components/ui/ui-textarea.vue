<template>
  <div v-if="icon" class="relative">
    <div class="absolute top-3 left-0 pl-4 flex items-start pointer-events-none text-slate-400">
      <component :is="icon" class="w-4 h-4" />
    </div>
    <textarea ref="textareaRef" v-model="modelValue" v-bind="$attrs" :placeholder="placeholder" :required="required" :disabled="disabled" :rows="rows" :maxlength="maxlength" :class="finalClass" />
  </div>
  <textarea v-else ref="textareaRef" v-model="modelValue" v-bind="$attrs" :placeholder="placeholder" :required="required" :disabled="disabled" :rows="rows" :maxlength="maxlength" :class="finalClass" />
</template>

<script setup lang="ts">
import { computed, onMounted, ref, type Component } from "vue";

defineOptions({ inheritAttrs: false });

const modelValue = defineModel<string | null>();

// Referensi elemen textarea, dipakai buat autofocus (sama pola dengan ui-input).
const textareaRef = ref<HTMLTextAreaElement | null>(null);

const props = withDefaults(
  defineProps<{
    variant?: "emerald" | "indigo" | "brand-red" | "brand-orange" | "brand-yellow" | "brand-navy" | "brand-blue" | "brand-indigo" | "brand-skyblue";
    placeholder?: string;
    required?: boolean;
    disabled?: boolean;
    rows?: number;
    maxlength?: number;
    class?: string;
    highlight?: boolean;
    icon?: Component;
    autofocus?: boolean;
    resize?: "none" | "vertical" | "both"; // default "vertical" -- paling wajar buat textarea
  }>(),
  {
    variant: "brand-blue",
    required: false,
    disabled: false,
    highlight: false,
    autofocus: false,
    rows: 4,
    resize: "vertical",
  },
);

const highlightVariants: Record<string, string> = {
  emerald: "border-emerald-400 bg-emerald-50/40 text-emerald-900 focus:bg-slate-50 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100",
  indigo: "border-indigo-400 bg-indigo-50/40 text-indigo-900 focus:bg-slate-50 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100",
  "brand-red": "border-brand-red-400 bg-brand-red-50/40 text-brand-red-900 focus:bg-slate-50 focus:border-brand-red-500 focus:ring-2 focus:ring-brand-red-100",
  "brand-orange": "border-brand-orange-400 bg-brand-orange-50/40 text-brand-orange-900 focus:bg-slate-50 focus:border-brand-orange-500 focus:ring-2 focus:ring-brand-orange-100",
  "brand-yellow": "border-brand-yellow-400 bg-brand-yellow-50/40 text-brand-yellow-900 focus:bg-slate-50 focus:border-brand-yellow-500 focus:ring-2 focus:ring-brand-yellow-100",
  "brand-navy": "border-brand-navy-400 bg-brand-navy-50/40 text-brand-navy-900 focus:bg-slate-50 focus:border-brand-navy-500 focus:ring-2 focus:ring-brand-navy-100",
  "brand-blue": "border-brand-blue-400 bg-brand-blue-50/40 text-brand-blue-900 focus:bg-slate-50 focus:border-brand-blue-500 focus:ring-2 focus:ring-brand-blue-100",
  "brand-indigo": "border-brand-indigo-400 bg-brand-indigo-50/40 text-brand-indigo-900 focus:bg-slate-50 focus:border-brand-indigo-500 focus:ring-2 focus:ring-brand-indigo-100",
  "brand-skyblue": "border-brand-skyblue-400 bg-brand-skyblue-50/40 text-brand-skyblue-900 focus:bg-slate-50 focus:border-brand-skyblue-500 focus:ring-2 focus:ring-brand-skyblue-100",
};

const variantClasses = computed(() => {
  if (props.highlight) {
    return highlightVariants[props.variant];
  }
  const variants: Record<string, string> = {
    emerald: "border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100",
    indigo: "border-indigo-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100",
    "brand-red": "border-slate-200 focus:border-brand-red-500 focus:ring-2 focus:ring-brand-red-100",
    "brand-orange": "border-slate-200 focus:border-brand-orange-500 focus:ring-2 focus:ring-brand-orange-100",
    "brand-yellow": "border-slate-200 focus:border-brand-yellow-500 focus:ring-2 focus:ring-brand-yellow-100",
    "brand-navy": "border-slate-200 focus:border-brand-navy-500 focus:ring-2 focus:ring-brand-navy-100",
    "brand-blue": "border-slate-200 focus:border-brand-blue-500 focus:ring-2 focus:ring-brand-blue-100",
    "brand-indigo": "border-slate-200 focus:border-brand-indigo-500 focus:ring-2 focus:ring-brand-indigo-100",
    "brand-skyblue": "border-slate-200 focus:border-brand-skyblue-500 focus:ring-2 focus:ring-brand-skyblue-100",
  };
  return variants[props.variant];
});

const resizeClass = computed(() => {
  const map: Record<string, string> = {
    none: "resize-none",
    vertical: "resize-y",
    both: "resize",
  };
  return map[props.resize];
});

const finalClass = computed(() =>
  cn("block w-full rounded-xl font-semibold py-2.5 border bg-slate-50 text-slate-700  text-xs outline-none transition-all disabled:opacity-60 disabled:cursor-not-allowed leading-relaxed placeholder:text-slate-400 placeholder:font-normal", props.icon ? "pl-11 pr-4" : "px-3", resizeClass.value, variantClasses.value, props.class),
);

onMounted(() => {
  if (props.autofocus) {
    setTimeout(() => {
      textareaRef.value?.focus();
    }, 150);
  }
});
</script>
