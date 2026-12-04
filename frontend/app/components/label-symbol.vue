<template>
  <svg viewBox="0 0 24 24" fill="currentColor" role="img" :aria-label="symbolName(name)" v-html="inner"></svg>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { symbolName, symbolSvg } from "~/composable/labelSymbols";

/** Menggambar satu simbol legenda (SVG, mengikuti warna teks). Ukuran diatur lewat class dari pemakainya. */
const props = defineProps<{ name?: string | null }>();

const inner = computed(() => symbolSvg(props.name));
</script>