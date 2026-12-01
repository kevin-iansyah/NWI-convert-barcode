<template>
  <span :class="finalClass">
    <component :is="icon" v-if="icon" class="w-4 h-4 shrink-0" />
    <slot />
  </span>
</template>

<script setup lang="ts">
import { computed, type Component } from "vue";

const props = withDefaults(
  defineProps<{
    variant?: "rose" | "amber" | "blue" | "emerald" | "violet" | "cyan" | "teal" | "indigo" | "slate" | "brand-red" | "brand-orange" | "brand-yellow" | "brand-navy" | "brand-blue" | "brand-indigo" | "brand-skyblue";
    tone?: "solid" | "soft";
    icon?: Component;
    class?: string;
  }>(),
  {
    variant: "emerald",
    tone: "solid",
  },
);

const solidVariantMap: Record<string, string> = {
  rose: "bg-gradient-to-br from-rose-600 to-rose-700 text-white", // Rose 600 vs 400
  amber: "bg-gradient-to-br from-amber-500 to-amber-600 text-white", // Amber 600 vs 400
  blue: "bg-gradient-to-br from-blue-600 to-blue-700 text-white", // Blue 600 vs 400
  emerald: "bg-gradient-to-br from-emerald-600 to-emerald-700 text-white", // Emerald 600 vs 400
  violet: "bg-gradient-to-br from-violet-500 to-violet-600 text-white", // Violet 600 vs 400
  cyan: "bg-gradient-to-br from-cyan-500 to-cyan-600 text-white", // Cyan 600 vs 400
  teal: "bg-gradient-to-br from-teal-500 to-teal-600 text-white", // Teal 600 vs 400
  indigo: "bg-gradient-to-br from-indigo-600 to-indigo-700 text-white",
  slate: "bg-gradient-to-br from-slate-400 to-slate-500 text-white",
  // Brand palette
  "brand-red": "bg-gradient-to-br from-brand-red-500 to-brand-red-400 text-white",
  "brand-orange": "bg-gradient-to-br from-brand-orange-500 to-brand-orange-400 text-white",
  "brand-yellow": "bg-gradient-to-br from-brand-yellow-500 to-brand-yellow-400 text-brand-navy-900",
  "brand-navy": "bg-gradient-to-br from-brand-navy-500 to-brand-navy-400 text-white",
  "brand-blue": "bg-gradient-to-br from-brand-blue-500 to-brand-blue-400 text-white",
  "brand-indigo": "bg-gradient-to-br from-brand-indigo-500 to-brand-indigo-400 text-white",
  "brand-skyblue": "bg-gradient-to-br from-brand-skyblue-500 to-brand-skyblue-400 text-white",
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
  // Brand palette
  "brand-red": "bg-brand-red-50 text-brand-red-500",
  "brand-orange": "bg-brand-orange-50 text-brand-orange-500",
  "brand-yellow": "bg-brand-yellow-50 text-brand-yellow-600",
  "brand-navy": "bg-brand-navy-50 text-brand-navy-500",
  "brand-blue": "bg-brand-blue-50 text-brand-blue-500",
  "brand-indigo": "bg-brand-indigo-50 text-brand-indigo-500",
  "brand-skyblue": "bg-brand-skyblue-100 text-brand-skyblue-600",
};

const finalClass = computed(() => cn("px-2.5 py-1 rounded-full font-bold text-[10px] capitalize tracking-wider inline-flex items-center justify-center gap-1", props.tone === "soft" ? softVariantMap[props.variant] : "shadow-sm " + solidVariantMap[props.variant], props.class));
</script>
