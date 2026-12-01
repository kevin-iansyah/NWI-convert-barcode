<template>
  <button type="button" :disabled="disabled || loading" :class="finalClass" v-bind="$attrs">
    <component :is="loading ? Loader2 : icon" v-if="loading || icon" class="w-3.5 h-3.5 shrink-0" :class="{ 'animate-spin': loading }" />
    <slot v-if="!iconOnly" />
  </button>
</template>

<script setup lang="ts">
import { computed, type Component } from "vue";
import { Loader2 } from "@lucide/vue";

// inheritAttrs: false -- $attrs dipasang manual ke <button> di atas (bukan ke root implisit),
// supaya prop `disabled` yang kita declare sendiri yang menang, bukan attribute fallthrough Vue.
// `type="button"` ditaruh sebelum v-bind="$attrs", jadi masih bisa di-override (mis. type="submit").
defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    variant?: "rose" | "amber" | "blue" | "emerald" | "violet" | "cyan" | "teal" | "indigo" | "slate" | "sky" | "brand-red" | "brand-orange" | "brand-yellow" | "brand-navy" | "brand-blue" | "brand-indigo" | "brand-skyblue";
    tone?: "solid" | "soft";
    icon?: Component;
    iconOnly?: boolean;
    class?: string;
    disabled?: boolean;
    loading?: boolean; // true -> icon diganti spinner otomatis + tombol ikut ter-disable
  }>(),
  {
    variant: "emerald",
    tone: "solid",
    iconOnly: false,
    disabled: false,
    loading: false,
  },
);

const solidVariantMap: Record<string, string> = {
  rose: "bg-rose-600 text-white",
  amber: "bg-amber-500 text-white",
  blue: "bg-blue-600 text-white",
  emerald: "bg-emerald-600 text-white",
  violet: "bg-violet-500 text-white",
  cyan: "bg-cyan-500 text-white",
  teal: "bg-teal-500 text-white",
  indigo: "bg-indigo-600 text-white",
  slate: "bg-slate-400 text-white",
  sky: "bg-sky-400 text-white",

  "brand-red": "bg-brand-red-600 text-white",
  "brand-orange": "bg-brand-orange-500 text-white",
  "brand-yellow": "bg-brand-yellow-500 text-brand-navy-900",
  "brand-navy": "bg-brand-navy-600 text-white",
  "brand-blue": "bg-brand-blue-600 text-white",
  "brand-indigo": "bg-brand-indigo-500 text-white",
  "brand-skyblue": "bg-brand-skyblue-500 text-brand-navy-900",
};

const softVariantMap: Record<string, string> = {
  rose: "bg-rose-50 text-rose-700",
  amber: "bg-amber-50 text-amber-700",
  blue: "bg-blue-50 text-blue-700",
  emerald: "bg-emerald-50 text-emerald-700",
  violet: "bg-violet-50 text-violet-700",
  cyan: "bg-cyan-50 text-cyan-700",
  teal: "bg-teal-50 text-teal-700",
  indigo: "bg-indigo-50 text-indigo-700",
  slate: "bg-slate-100 text-slate-600",
  sky: "bg-sky-50 text-sky-700",

  "brand-red": "bg-brand-red-50 text-brand-red-700",
  "brand-orange": "bg-brand-orange-50 text-brand-orange-700",
  "brand-yellow": "bg-brand-yellow-50 text-brand-yellow-800",
  "brand-navy": "bg-brand-navy-50 text-brand-navy-700",
  "brand-blue": "bg-brand-blue-50 text-brand-blue-700",
  "brand-indigo": "bg-brand-indigo-50 text-brand-indigo-700",
  "brand-skyblue": "bg-brand-skyblue-100 text-brand-skyblue-800",
};

const finalClass = computed(() =>
  cn(
    props.iconOnly ? "w-8 h-8" : "px-2.5 py-2",
    "rounded-lg font-semibold text-[11px] text-center capitalize tracking-wider inline-flex items-center justify-center gap-1 cursor-pointer",
    "disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none",
    props.tone === "soft" ? softVariantMap[props.variant] : "shadow-sm " + solidVariantMap[props.variant],
    props.class,
  ),
);
</script>
