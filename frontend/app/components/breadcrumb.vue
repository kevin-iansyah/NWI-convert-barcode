<template>
  <nav class="flex items-center gap-1.5 text-xs md:text[13px]" aria-label="Breadcrumb">
    <template v-for="(item, idx) in items" :key="idx">
      <!-- Ellipsis (item yang di-collapse) -->
      <span v-if="item.ellipsis" class="flex items-center justify-center w-5 h-5 text-slate-300">
        <MoreHorizontal class="w-4 h-4" />
      </span>

      <!-- Item bisa diklik (bukan current page) -->
      <NuxtLink v-else-if="item.to && idx !== items.length - 1" :to="item.to" class="flex items-center gap-1.5 text-slate-500 hover:text-brand-blue-500 transition-colors font-medium">
        <component :is="item.icon" v-if="item.icon" class="w-3.5 h-3.5 shrink-0" />
        <span>{{ item.label }}</span>
      </NuxtLink>

      <!-- Current page (item terakhir, atau item tanpa link) -->
      <span v-else class="flex items-center gap-1.5 font-black" :class="idx === items.length - 1 ? 'text-brand-blue-500 font-semibold' : 'text-slate-500'" :aria-current="idx === items.length - 1 ? 'page' : undefined">
        <component :is="item.icon" v-if="item.icon" class="w-3.5 h-3.5 shrink-0" />
        <span>{{ item.label }}</span>
      </span>

      <!-- Separator -->
      <ChevronRight v-if="idx < items.length - 1" class="w-3.5 h-3.5 text-slate-300 shrink-0" />
    </template>
  </nav>
</template>

<script setup lang="ts">
import { ChevronRight, MoreHorizontal } from "@lucide/vue";
import type { Component } from "vue";

export type BreadcrumbItem = {
  label: string;
  to?: string;
  icon?: Component;
  ellipsis?: boolean;
};

defineProps<{
  items: BreadcrumbItem[];
}>();
</script>
