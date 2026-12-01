<template>
  <div class="text-center text-slate-400 px-4 md:px-6 py-20 bg-white rounded-2xl">
    <div class="mx-auto mb-3 w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-brand-blue">
      <Loader2 class="w-7 h-7 animate-spin" />
    </div>
    <p class="text-sm font-medium text-slate-500">{{ message }}</p>
    <p v-if="description" class="text-xs mt-1">{{ description }}</p>
  </div>
</template>

<script setup lang="ts">
import { Loader2 } from "@lucide/vue";

withDefaults(
  defineProps<{
    message?: string;
    description?: string;
  }>(),
  {
    message: "Memuat data...",
  },
);
</script>
 