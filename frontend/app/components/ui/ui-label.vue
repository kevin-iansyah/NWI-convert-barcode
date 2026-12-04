<template>
  <label :for="htmlFor" :class="finalClass">
    <slot>{{ text }}</slot>
  </label>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    text?: string;
    htmlFor?: string;
    highlight?: boolean;
    class?: string;
  }>(),
  {
    highlight: false,
  },
);

const finalClass = computed(() => cn("block text-[11px] font-semibold uppercase tracking-wide mb-1.5", props.highlight ? "text-emerald-700" : "text-slate-400", props.class));
</script>
