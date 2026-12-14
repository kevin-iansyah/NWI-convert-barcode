<template>
  <div class="max-w-7xl mx-auto space-y-6 md:space-y-8 px-2 md:px-0">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative z-20">
      <page-header title="Gudang" subtitle="Riwayat penerimaan roll yang masuk gudang" />
      <ui-button variant="brand-navy" :icon="PackageCheck" @click="navigateTo('/gudang/terima')">Terima Barang</ui-button>
    </div>

    <div class="bg-white backdrop-blur-xl rounded-2xl border border-white/60 shadow-sm w-full min-w-0 overflow-hidden">
      <!-- Filter -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4">
        <ui-input v-model="search" type="text" :icon="Search" placeholder="Cari nomor penerimaan atau material..." />
        <input v-model="dateFrom" type="date" aria-label="Dari tanggal" class="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700" />
        <input v-model="dateTo" type="date" aria-label="Sampai tanggal" class="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700" />
      </div>

      <loading-panel-table v-if="loading && receipts.length === 0" message="Memuat daftar penerimaan..." />

      <empty-state-table v-else-if="receipts.length === 0" :icon="Warehouse" message="Belum ada penerimaan yang cocok." description='Gunakan tombol "Terima Barang" untuk mencatat roll yang masuk gudang.' />

      <div v-else>
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-slate-100 text-xs">
            <thead class="sticky top-0 z-10 bg-brand-blue backdrop-blur-md text-white text-[11px] uppercase font-bold tracking-wider shadow-[0_1px_0_rgba(15,23,42,.05)]">
              <tr>
                <th class="px-3 md:px-5 py-3 md:py-4 text-left">No. Penerimaan</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-left whitespace-nowrap">Waktu Terima</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-left">Material</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-center">Bal</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-center">Roll</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-left">Penerima</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-center w-28">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-50 text-slate-600">
              <tr v-for="r in receipts" :key="r.id" class="bg-white hover:bg-slate-50/50 transition-colors cursor-pointer" @click="navigateTo(`/gudang/${r.id}`)">
                <td class="px-3 md:px-5 py-3 md:py-4 font-bold text-slate-800 font-mono">{{ r.receiptNo ?? `#${r.id}` }}</td>
                <td class="px-3 md:px-5 py-3 md:py-4 font-medium whitespace-nowrap">{{ formatDateTime(r.createdAt) }}</td>
                <td class="px-3 md:px-5 py-3 md:py-4">
                  <p class="font-bold text-slate-800 font-mono">{{ r.materialCode }}</p>
                  <p class="text-[11px] font-semibold text-slate-400">{{ r.productName }}</p>
                </td>
                <td class="px-3 md:px-5 py-3 md:py-4 text-center font-medium tabular-nums">
                  {{ r.baleCount }}
                  <span v-if="r.cancelledBaleCount" class="text-rose-500">(+{{ r.cancelledBaleCount }} batal)</span>
                </td>
                <td class="px-3 md:px-5 py-3 md:py-4 text-center font-medium tabular-nums">{{ r.rollCount }}</td>
                <td class="px-3 md:px-5 py-3 md:py-4 font-medium">{{ r.receivedBy ?? "-" }}</td>
                <td class="px-3 md:px-5 py-3 md:py-4 text-center">
                  <ui-button variant="brand-navy" tone="solid" @click.stop="navigateTo(`/gudang/${r.id}`)">Detail</ui-button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Paginasi -->
        <div class="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100 px-4 md:px-5 py-3">
          <p class="text-xs font-semibold text-slate-500">Halaman {{ page }} dari {{ totalPages }} &bull; {{ total }} penerimaan</p>
          <div class="flex items-center gap-2">
            <ui-button variant="slate" tone="soft" :icon="ChevronLeft" :disabled="page <= 1 || loading" @click="page--">Sebelumnya</ui-button>
            <ui-button variant="slate" tone="soft" :disabled="page >= totalPages || loading" @click="page++">Berikutnya</ui-button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { toast } from "vue-sonner";
import { ChevronLeft, PackageCheck, Search, Warehouse } from "@lucide/vue";
import { useApi } from "~/composable/useApi";
import { errorMessage } from "~/composable/useErrorMessage";
import { usePagination } from "~/composable/usePagination";
import type { Paginated } from "~/types/labelTypes";
import type { ReceiptRow } from "~/types/warehouseTypes";

useHead({ title: "Gudang" });

const api = useApi();

const receipts = ref<ReceiptRow[]>([]);
const loading = ref(false);
const { page, pageSize, total, totalPages, applyMeta, reset } = usePagination(20);

const search = ref("");
const appliedSearch = ref(""); // search yang sudah di-debounce
const dateFrom = ref("");
const dateTo = ref("");

const fetchReceipts = async () => {
  loading.value = true;
  try {
    const res = await api<Paginated<ReceiptRow>>("/warehouse/receipts", {
      query: {
        page: page.value,
        limit: pageSize.value,
        search: appliedSearch.value || undefined,
        dateFrom: dateFrom.value || undefined,
        dateTo: dateTo.value || undefined,
      },
    });
    receipts.value = res.data;
    applyMeta(res.meta);
  } catch (err: any) {
    console.error("Gagal memuat penerimaan:", err);
    toast?.error("Gagal Memuat Penerimaan", { description: errorMessage(err, "Terjadi kesalahan saat mengambil daftar penerimaan.") });
  } finally {
    loading.value = false;
  }
};

/** Kembali ke halaman 1 lalu muat ulang (bila sudah di halaman 1, perubahan page tidak memicu muat ulang). */
const reload = () => {
  if (page.value !== 1) reset();
  else fetchReceipts();
};

// Debounce pencarian
let searchTimer: ReturnType<typeof setTimeout> | undefined;
watch(search, (v) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => (appliedSearch.value = v.trim()), 300);
});
watch([appliedSearch, dateFrom, dateTo], reload);
watch(page, fetchReceipts);

onMounted(fetchReceipts);
onBeforeUnmount(() => clearTimeout(searchTimer));

const formatDateTime = (iso: string) => new Date(iso).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" });
</script>
