<template>
  <div class="max-w-7xl mx-auto space-y-6 md:space-y-8 px-2 md:px-0">
    <!-- Header -->
    <page-header title="Cetak Label" subtitle="Pilih material item yang sedang diproduksi untuk membuat stiker" />

    <!-- Table -->
    <div class="bg-white backdrop-blur-xl rounded-2xl border border-white/60 shadow-sm w-full min-w-0 overflow-hidden">
      <!-- Filter -->
      <div class="p-4 max-w-lg">
        <ui-input v-model="searchQuery" type="text" :icon="Search" placeholder="Cari Material Code, Product Name, atau Spec..." />
      </div>

      <loading-panel-table v-if="loading" message="Memuat daftar material item..." />

      <empty-state-table v-else-if="items.length === 0" :icon="Package" message="Belum ada material item aktif." description="Minta admin menambahkan atau mengaktifkan material item di menu Master." />

      <empty-state-table v-else-if="filteredItems.length === 0" :icon="Search" message="Tidak ada material item yang cocok." description="Ubah kata kunci pencarian." />

      <div v-else>
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-slate-100 text-xs">
            <thead class="sticky top-0 z-10 bg-brand-blue backdrop-blur-md text-white text-[11px] uppercase font-bold tracking-wider shadow-[0_1px_0_rgba(15,23,42,.05)]">
              <tr>
                <th class="px-3 md:px-5 py-3 md:py-4 text-left w-12">No</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-left">Material Code</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-left">Product Name</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-left">Spec</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-right whitespace-nowrap">Berat (kg)</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-right whitespace-nowrap">Panjang (m)</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-center whitespace-nowrap">Legenda Label</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-center w-32">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-50 text-slate-600">
              <tr v-for="(it, idx) in filteredItems" :key="it.id" class="bg-white hover:bg-slate-50/50 transition-colors cursor-pointer" @click="open(it)">
                <td class="px-3 md:px-5 py-3 md:py-4 font-semibold text-slate-400">{{ idx + 1 }}</td>
                <td class="px-3 md:px-5 py-3 md:py-4 font-bold text-slate-800 font-mono">{{ it.materialCode }}</td>
                <td class="px-3 md:px-5 py-3 md:py-4 font-semibold text-slate-800">{{ it.productName }}</td>
                <td class="px-3 md:px-5 py-3 md:py-4 font-medium">{{ it.spec }}</td>
                <td class="px-3 md:px-5 py-3 md:py-4 text-right font-medium tabular-nums">{{ formatNumber(it.weight) }}</td>
                <td class="px-3 md:px-5 py-3 md:py-4 text-right font-medium tabular-nums">{{ formatNumber(it.length) }}</td>
                <td class="px-3 md:px-5 py-3 md:py-4 text-center">
                  <!-- Legenda yang tercetak di label: kotak warna berisi simbol + nama warna -->
                  <div class="inline-flex items-center gap-2">
                    <span class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-slate-300 text-slate-800" :style="{ backgroundColor: it.paperColor }">
                      <span v-if="it.paperSymbol" class="inline-flex h-4 w-4 [&>svg]:h-full [&>svg]:w-full" v-html="symbolMarkup(it.paperSymbol)"></span>
                    </span>
                    <span class="font-semibold">{{ it.paperColorName }}</span>
                  </div>
                </td>
                <td class="px-3 md:px-5 py-3 md:py-4 text-center">
                  <ui-button variant="brand-navy" tone="solid" @click.stop="open(it)">Buka</ui-button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { toast } from "vue-sonner";
import { Search, Package } from "@lucide/vue";
import { useApi } from "~/composable/useApi";
import { errorMessage } from "~/composable/useErrorMessage";
import { symbolMarkup } from "~/composable/labelSymbols";
import type { MaterialItemRow } from "~/types/labelTypes";

useHead({ title: "Cetak Label" });

const api = useApi();

const items = ref<MaterialItemRow[]>([]);
const loading = ref(false);
const searchQuery = ref("");

// Filter di sisi klien karena jumlah material item relatif sedikit
const filteredItems = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  if (!q) return items.value;
  return items.value.filter((it) => [it.materialCode, it.productName, it.spec].some((v) => v?.toLowerCase().includes(q)));
});

onMounted(async () => {
  loading.value = true;
  try {
    // Hanya item aktif; untuk OPERATOR backend memang sudah memaksa begini
    items.value = await api<MaterialItemRow[]>("/material-item", { query: { isActive: "true" } });
  } catch (err: any) {
    console.error("Gagal memuat material item:", err);
    toast?.error("Gagal Memuat Data", { description: errorMessage(err, "Terjadi kesalahan saat mengambil daftar material item.") });
  } finally {
    loading.value = false;
  }
});

const open = (item: MaterialItemRow) => navigateTo(`/label/${item.id}`);

const formatNumber = (n: number) => Number(n).toLocaleString("id-ID", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
</script>
