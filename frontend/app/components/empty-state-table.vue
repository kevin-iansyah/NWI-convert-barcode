<template>
  <div class="text-center text-slate-400 px-4 md:px-6 py-20 bg-white/80">
    <div class="mx-auto mb-3 w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center" :class="iconColorClass">
      <component :is="icon" class="w-7 h-7" />
    </div>
    <p class="text-xs font-semibold text-slate-500">{{ message }}</p>
    <p v-if="description" class="text-xs mt-1">{{ description }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, type Component } from "vue";

const props = withDefaults(
  defineProps<{
    message: string;
    description?: string;
    icon: Component;
    variant?: "slate" | "emerald" | "indigo" | "amber" | "rose" | "brand-red" | "brand-orange" | "brand-yellow" | "brand-navy" | "brand-blue" | "brand-indigo" | "brand-skyblue";
  }>(),
  {
    variant: "brand-navy",
  },
);

const variantMap: Record<string, string> = {
  slate: "text-slate-300",
  emerald: "text-emerald-300",
  indigo: "text-indigo-300",
  amber: "text-amber-300",
  rose: "text-rose-300",
  // Brand palette
  "brand-red": "text-brand-red-300",
  "brand-orange": "text-brand-orange-300",
  "brand-yellow": "text-brand-yellow-400",
  "brand-navy": "text-brand-navy-300",
  "brand-blue": "text-brand-blue-300",
  "brand-indigo": "text-brand-indigo-300",
  "brand-skyblue": "text-brand-skyblue-400",
};

const iconColorClass = computed(() => variantMap[props.variant]);
</script>
