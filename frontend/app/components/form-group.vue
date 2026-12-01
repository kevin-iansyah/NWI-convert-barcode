<template>
  <div>
    <div class="flex items-center gap-0.5">
      <ui-label :text="label" :highlight="highlight" :html-for="htmlFor" :icon="icon" :icon-class="iconClass" :class="labelClass" />
      <span v-if="required" class="text-brand-blue font-bold leading-none text-xs mb-2">*</span>
    </div>
    <slot />
  </div>
</template>

<script setup lang="ts">
import type { Component } from "vue";

withDefaults(
  defineProps<{
    label: string;
    highlight?: boolean;
    htmlFor?: string;
    icon?: Component;
    iconClass?: string;
    labelClass?: string;
    required?: boolean;
  }>(),
  {
    highlight: false,
    required: false,
  },
);
</script>
