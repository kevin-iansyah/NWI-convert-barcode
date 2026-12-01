<template>
  <div v-if="icon" class="relative">
    <div class="absolute inset-y-0 left-0 px-3 flex items-center pointer-events-none text-white bg-brand-navy rounded-l-xl">
      <component :is="icon" class="w-3.5 h-3.5" />
    </div>

    <input ref="inputRef" v-model="modelValue" v-bind="$attrs" :type="inputType" :placeholder="placeholder" :required="required" :disabled="disabled" :step="step" :min="min" :max="max" :class="finalClass" />

    <!-- Show / Hide Password -->
    <button
      v-if="passwordToggle && type === 'password'"
      type="button"
      :disabled="disabled"
      class="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-brand-navy transition-colors disabled:opacity-50"
      @click="showPassword = !showPassword"
      :aria-label="showPassword ? 'Sembunyikan password' : 'Tampilkan password'"
    >
      <EyeOff v-if="showPassword" class="w-4 h-4" />
      <Eye v-else class="w-4 h-4" />
    </button>
  </div>

  <div v-else class="relative">
    <input ref="inputRef" v-model="modelValue" v-bind="$attrs" :type="inputType" :placeholder="placeholder" :required="required" :disabled="disabled" :step="step" :min="min" :max="max" :class="finalClass" />

    <!-- Show / Hide Password -->
    <button
      v-if="passwordToggle && type === 'password'"
      type="button"
      :disabled="disabled"
      class="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-brand-navy transition-colors disabled:opacity-50"
      @click="showPassword = !showPassword"
      :aria-label="showPassword ? 'Sembunyikan password' : 'Tampilkan password'"
    >
      <EyeOff v-if="showPassword" class="w-4 h-4" />
      <Eye v-else class="w-4 h-4" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, type Component } from "vue";
import { Eye, EyeOff } from "@lucide/vue";

defineOptions({ inheritAttrs: false });

const modelValue = defineModel<string | number | null>();

const inputRef = ref<HTMLInputElement | null>(null);

const props = withDefaults(
  defineProps<{
    type?: string;
    variant?: "emerald" | "indigo" | "brand-red" | "brand-orange" | "brand-yellow" | "brand-navy" | "brand-blue" | "brand-indigo" | "brand-skyblue";
    placeholder?: string;
    required?: boolean;
    disabled?: boolean;
    step?: string | number;
    min?: string | number;
    max?: string | number;
    class?: string;
    highlight?: boolean;
    icon?: Component;
    autofocus?: boolean;
    passwordToggle?: boolean;
  }>(),
  {
    type: "text",
    variant: "brand-blue",
    required: false,
    disabled: false,
    highlight: false,
    autofocus: false,
    passwordToggle: false,
  },
);

const showPassword = ref(false);

const inputType = computed(() => {
  if (props.type === "password" && props.passwordToggle) {
    return showPassword.value ? "text" : "password";
  }

  return props.type;
});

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

const finalClass = computed(() =>
  cn(
    "block w-full rounded-xl font-semibold py-2.5 border bg-slate-50 text-slate-700 text-xs outline-none transition-all disabled:opacity-60 disabled:cursor-not-allowed placeholder:text-slate-400 placeholder:font-normal",
    props.icon ? "pl-11 pr-11" : props.passwordToggle ? "pl-3 pr-11" : "px-3",
    variantClasses.value,
    props.type === "number" ? "font-mono" : "",
    props.class,
  ),
);

onMounted(() => {
  if (props.autofocus) {
    setTimeout(() => {
      inputRef.value?.focus();
    }, 150);
  }
});
</script>
