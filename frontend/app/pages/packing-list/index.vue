<template>
  <div class="max-w-7xl mx-auto space-y-6 md:space-y-8 px-2 md:px-0">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative z-20">
      <page-header title="Packing List" subtitle="Susun bal di gudang menjadi dokumen pengiriman" />
      <ui-button variant="brand-navy" :icon="Plus" @click="navigateTo('/packing-list/baru')">Buat Packing List</ui-button>
    </div>

    <div class="bg-white backdrop-blur-xl rounded-2xl border border-white/60 shadow-sm w-full min-w-0 overflow-hidden">
      <!-- Filter -->
      <div class="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4">
        <ui-input v-model="search" type="text" :icon="Search" placeholder="Cari No. PL, Invoice, PO, Container..." />
        <ui-select v-model="status" :options="statusOptions" />
        <input v-model="dateFrom" type="date" aria-label="Tanggal kirim dari" class="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700" />
        <input v-model="dateTo" type="date" aria-label="Tanggal kirim sampai" class="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700" />
      </div>

      <loading-panel-table v-if="loading && lists.length === 0" message="Memuat daftar packing list..." />

      <empty-state-table v-else-if="lists.length === 0" :icon="ClipboardList" message="Belum ada packing list yang cocok." description='Gunakan tombol "Buat Packing List" untuk menyusun pengiriman.' />

      <div v-else>
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-slate-100 text-xs">
            <thead class="sticky top-0 z-10 bg-brand-blue backdrop-blur-md text-white text-[11px] uppercase font-bold tracking-wider shadow-[0_1px_0_rgba(15,23,42,.05)]">
              <tr>
                <th class="px-3 md:px-5 py-3 md:py-4 text-left">No. PL</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-left whitespace-nowrap">Tgl Kirim</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-left">Produk</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-left">Invoice / PO</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-left">Container</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-center">Bal</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-center">Roll</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-center">Status</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-center w-28">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-50 text-slate-600">
              <tr v-for="p in lists" :key="p.id" class="bg-white hover:bg-slate-50/50 transition-colors cursor-pointer" @click="navigateTo(`/packing-list/${p.id}`)">
                <td class="px-3 md:px-5 py-3 md:py-4 font-bold text-slate-800 font-mono">{{ p.listNo ?? `#${p.id}` }}</td>
                <td class="px-3 md:px-5 py-3 md:py-4 font-medium whitespace-nowrap">{{ formatDate(p.deliveryDate) }}</td>
                <td class="px-3 md:px-5 py-3 md:py-4">
                  <p class="font-bold text-slate-800">{{ p.productName }}</p>
                  <p class="text-[11px] font-semibold text-slate-400 font-mono">{{ p.materialCode }}</p>
                </td>
                <td class="px-3 md:px-5 py-3 md:py-4">
                  <p class="font-medium">{{ p.invoiceNo ?? "-" }}</p>
                  <p class="text-[11px] font-semibold text-slate-400">{{ p.poNo ?? "-" }}</p>
                </td>
                <td class="px-3 md:px-5 py-3 md:py-4 font-medium">{{ p.containerNo ?? "-" }}</td>
                <td class="px-3 md:px-5 py-3 md:py-4 text-center font-medium tabular-nums">{{ p.baleCount }}</td>
                <td class="px-3 md:px-5 py-3 md:py-4 text-center font-medium tabular-nums">{{ p.rollCount }}</td>
                <td class="px-3 md:px-5 py-3 md:py-4 text-center">
                  <ui-badge :variant="STATUS_VARIANT[p.status]" tone="solid">{{ STATUS_TEXT[p.status] }}</ui-badge>
                </td>
                <td class="px-3 md:px-5 py-3 md:py-4 text-center">
                  <ui-button variant="brand-navy" tone="solid" @click.stop="navigateTo(`/packing-list/${p.id}`)">Buka</ui-button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Paginasi -->
        <div class="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100 px-4 md:px-5 py-3">
          <p class="text-xs font-semibold text-slate-500">Halaman {{ page }} dari {{ totalPages }} &bull; {{ total }} packing list</p>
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
import { ChevronLeft, ClipboardList, Plus, Search } from "@lucide/vue";
import { useApi } from "~/composable/useApi";
import { errorMessage } from "~/composable/useErrorMessage";
import { usePagination } from "~/composable/usePagination";
import type { Paginated } from "~/types/labelTypes";
import type { PackingListRow } from "~/types/packingTypes";

useHead({ title: "Packing List" });

const api = useApi();

const lists = ref<PackingListRow[]>([]);
const loading = ref(false);
const { page, pageSize, total, totalPages, applyMeta, reset } = usePagination(20);

const search = ref("");
const appliedSearch = ref(""); // search yang sudah di-debounce
const status = ref("");
const dateFrom = ref("");
const dateTo = ref("");

const statusOptions = [
  { label: "Semua Status", value: "" },
  { label: "Draft", value: "DRAFT" },
  { label: "Final", value: "FINAL" },
  { label: "Dibatalkan", value: "CANCELLED" },
];

/** Variant ui-badge per status (as const agar tipenya literal). */
const STATUS_VARIANT = { DRAFT: "amber", FINAL: "emerald", CANCELLED: "rose" } as const;
const STATUS_TEXT = { DRAFT: "Draft", FINAL: "Final", CANCELLED: "Dibatalkan" } as const;

const fetchLists = async () => {
  loading.value = true;
  try {
    const res = await api<Paginated<PackingListRow>>("/packing/lists", {
      query: {
        page: page.value,
        limit: pageSize.value,
        search: appliedSearch.value || undefined,
        status: status.value || undefined,
        dateFrom: dateFrom.value || undefined,
        dateTo: dateTo.value || undefined,
      },
    });
    lists.value = res.data;
    applyMeta(res.meta);
  } catch (err: any) {
    console.error("Gagal memuat packing list:", err);
    toast?.error("Gagal Memuat Packing List", { description: errorMessage(err, "Terjadi kesalahan saat mengambil daftar packing list.") });
  } finally {
    loading.value = false;
  }
};

/** Kembali ke halaman 1 lalu muat ulang (bila sudah di halaman 1, perubahan page tidak memicu muat ulang). */
const reload = () => {
  if (page.value !== 1) reset();
  else fetchLists();
};

// Debounce pencarian
let searchTimer: ReturnType<typeof setTimeout> | undefined;
watch(search, (v) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => (appliedSearch.value = v.trim()), 300);
});
watch([appliedSearch, status, dateFrom, dateTo], reload);
watch(page, fetchLists);

onMounted(fetchLists);
onBeforeUnmount(() => clearTimeout(searchTimer));

const formatDate = (d: string | null) => (d ? new Date(`${d}T00:00:00`).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) : "-");
</script>
