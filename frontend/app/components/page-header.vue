<template>
  <div>
    <h1 class="text-[26px] font-bold text-slate-800 tracking-tight">{{ title }}</h1>
    <p class="text-slate-500 text-[13px] font-medium w-full max-w-2xl">{{ subtitle }}</p>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title: string;
  subtitle: string;
}>();
</script>
