<template>
  <div class="flex items-center gap-4 p-4 md:p-6 border-b border-slate-100">
    <div v-if="icon" :class="iconBoxClass">
      <component :is="icon" class="w-4 h-4 text-white" />
    </div>
    <div>
      <h2 class="text-[15px] font-bold text-slate-700 leading-normal">{{ title }}</h2>
      <p v-if="subtitle" class="text-xs text-slate-500 font-medium">{{ subtitle }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, type Component } from "vue";

const props = withDefaults(
  defineProps<{
    title: string;
    subtitle?: string;
    icon?: Component;
    variant?: "amber" | "emerald" | "indigo" | "rose";
    class?: string;
  }>(),
  {
    variant: "emerald",
  },
);

const variantMap: Record<string, string> = {
  amber: "from-amber-500 to-yellow-600 shadow-amber-200",
  emerald: "from-emerald-500 to-teal-600 shadow-emerald-200",
  indigo: "from-indigo-500 to-blue-600 shadow-indigo-200",
  rose: "from-rose-500 to-red-600 shadow-rose-200",
};

const iconBoxClass = computed(() => cn("min-w-10 min-h-10 rounded-xl bg-gradient-to-br text-white flex items-center justify-center font-bold text-sm shadow-md", variantMap[props.variant], props.class));
</script>
