<template>
  <div v-if="total > 0" class="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
    <p class="text-slate-400 font-medium">
      Menampilkan <span class="text-slate-600 font-semibold">{{ from }} - {{ to }}</span> dari <span class="text-slate-600 font-semibold">{{ total }}</span> data
    </p>

    <div v-if="totalPages > 1" class="flex items-center gap-1">
      <ui-button variant="slate" tone="soft" :icon="ChevronLeft" icon-only title="Sebelumnya" :disabled="page <= 1 || loading" @click="emit('update:page', page - 1)" />

      <template v-for="(p, i) in pages" :key="i">
        <span v-if="p === '…'" class="px-1.5 text-slate-300">…</span>
        <ui-button v-else :variant="p === page ? 'brand-blue' : 'slate'" :tone="p === page ? 'solid' : 'soft'" :disabled="loading" class="min-w-8 justify-center" @click="p !== page && emit('update:page', p as number)">
          {{ p }}
        </ui-button>
      </template>

      <ui-button variant="slate" tone="soft" :icon="ChevronRight" icon-only title="Berikutnya" :disabled="page >= totalPages || loading" @click="emit('update:page', page + 1)" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { ChevronLeft, ChevronRight } from "@lucide/vue";

const props = defineProps<{
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  loading?: boolean;
}>();
const emit = defineEmits<{ "update:page": [page: number] }>();

const from = computed(() => (props.total === 0 ? 0 : (props.page - 1) * props.pageSize + 1));
const to = computed(() => Math.min(props.page * props.pageSize, props.total));

// 1 … (p-1) p (p+1) … terakhir
const pages = computed(() => {
  const tp = props.totalPages;
  const keep = [...new Set([1, tp, props.page - 1, props.page, props.page + 1].filter((n) => n >= 1 && n <= tp))].sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  keep.forEach((n, i) => {
    if (i > 0 && n - keep[i - 1]! > 1) out.push("…");
    out.push(n);
  });
  return out;
});
</script>
