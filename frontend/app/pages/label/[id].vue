<template>
  <div class="max-w-7xl mx-auto space-y-6 md:space-y-8 px-2 md:px-0">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative z-20">
      <div class="space-y-2 min-w-0">
        <NuxtLink to="/label" class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-brand-navy transition-colors">
          <ArrowLeft class="w-3.5 h-3.5" />
          Kembali ke daftar material item
        </NuxtLink>
        <page-header :title="item ? item.materialCode : 'Detail Material Item'" :subtitle="item ? `${item.productName} • ${item.spec}` : 'Memuat data...'" />
      </div>

      <ui-button variant="brand-navy" :icon="Printer" :disabled="!item || !item.isActive" @click="isCreateOpen = true">Buat Stiker</ui-button>
    </div>

    <div class="space-y-4 md:space-y-6">
      <!-- Info material item -->
      <loading-panel-table v-if="itemLoading" message="Memuat data material item..." />

      <div v-else-if="item" class="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div v-for="info in itemInfo" :key="info.label" class="bg-white rounded-2xl px-4 py-3 border border-white/60">
          <p class="text-[10px] font-black text-slate-400 tracking-widest uppercase">{{ info.label }}</p>
          <p class="mt-1 text-sm font-black text-slate-800 truncate">{{ info.value }}</p>
        </div>

        <div class="col-span-2 md:col-span-5 flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs font-semibold text-amber-800">
          <span class="w-4 h-4 rounded-full border border-slate-300 shrink-0" :style="{ backgroundColor: item.paperColor }"></span>
          <span>
            Gunakan kertas label: <strong>{{ item.paperColorName }}</strong>
          </span>
          <span v-if="!item.isActive" class="ml-auto rounded-full bg-rose-100 px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-rose-700">Material item nonaktif</span>
        </div>
      </div>

      <!-- Daftar stiker -->
      <div v-if="item" class="bg-white backdrop-blur-xl rounded-2xl border border-white/60 shadow-sm w-full min-w-0 overflow-hidden">
        <loading-panel-table v-if="listLoading && stickers.length === 0" message="Memuat daftar stiker..." />

        <empty-state-table v-else-if="stickers.length === 0" :icon="Tag" message="Belum ada stiker yang cocok." description='Gunakan tombol "Buat Stiker" untuk membuat stiker baru.' />

        <div v-else>
          <!-- Filter daftar stiker -->
          <div v-if="item" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4">
            <ui-input v-model="search" type="text" :icon="Search" placeholder="Cari Lot No...." />
            <ui-select v-model="statusFilter" :options="statusOptions" />
            <input v-model="dateFrom" type="date" aria-label="Dari tanggal" class="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700" />
            <input v-model="dateTo" type="date" aria-label="Sampai tanggal" class="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700" />
          </div>

          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-slate-100 text-xs">
              <thead class="sticky top-0 z-10 bg-brand-blue backdrop-blur-md text-white text-[11px] uppercase font-bold tracking-wider shadow-[0_1px_0_rgba(15,23,42,.05)]">
                <tr>
                  <th class="px-3 md:px-5 py-3 md:py-4 text-left w-12">No</th>
                  <th class="px-3 md:px-5 py-3 md:py-4 text-left">Lot No.</th>
                  <th class="px-3 md:px-5 py-3 md:py-4 text-left">PIC</th>
                  <th class="px-3 md:px-5 py-3 md:py-4 text-center">Hole</th>
                  <th class="px-3 md:px-5 py-3 md:py-4 text-center">Addition</th>
                  <th class="px-3 md:px-5 py-3 md:py-4 text-left whitespace-nowrap">Waktu Cetak</th>
                  <th class="px-3 md:px-5 py-3 md:py-4 text-center">Dicetak</th>
                  <th class="px-3 md:px-5 py-3 md:py-4 text-center">Status</th>
                  <th class="px-3 md:px-5 py-3 md:py-4 text-center w-72">Aksi Kontrol</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-50 text-slate-600">
                <tr v-for="(s, idx) in stickers" :key="s.id" class="bg-white hover:bg-slate-50/50 transition-colors" :class="{ 'opacity-60': s.status === 'VOID' }">
                  <td class="px-3 md:px-5 py-3 md:py-4 font-semibold text-slate-400">{{ (page - 1) * pageSize + idx + 1 }}</td>
                  <td class="px-3 md:px-5 py-3 md:py-4 font-bold text-slate-800 font-mono" :class="{ 'line-through': s.status === 'VOID' }">{{ s.lotNo }}</td>
                  <td class="px-3 md:px-5 py-3 md:py-4 font-medium">{{ s.picName }}</td>
                  <td class="px-3 md:px-5 py-3 md:py-4 text-center tabular-nums">{{ s.hole ?? "-" }}</td>
                  <td class="px-3 md:px-5 py-3 md:py-4 text-center tabular-nums">{{ s.addition ?? "-" }}</td>
                  <td class="px-3 md:px-5 py-3 md:py-4 font-medium whitespace-nowrap">{{ formatDateTime(s.createdAt) }}</td>
                  <td class="px-3 md:px-5 py-3 md:py-4 text-center tabular-nums">{{ s.printCount }}x</td>
                  <td class="px-3 md:px-5 py-3 md:py-4 text-center">
                    <ui-badge :variant="s.status === 'VOID' ? 'slate' : 'emerald'" tone="soft">{{ s.status === "VOID" ? "Void" : "Printed" }}</ui-badge>
                  </td>
                  <td class="px-3 md:px-5 py-3 md:py-4 text-center">
                    <div class="flex items-center justify-center gap-2">
                      <ui-button variant="brand-blue" tone="solid" @click="openPreview(s)">Preview</ui-button>
                      <ui-button variant="blue" tone="solid" :disabled="s.status === 'VOID'" @click="openReason('reprint', s)">Cetak Ulang</ui-button>
                      <ui-button variant="rose" tone="solid" :disabled="s.status === 'VOID'" @click="openReason('void', s)">Void</ui-button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Paginasi -->
        <div v-if="stickers.length > 0" class="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100 px-4 md:px-5 py-3">
          <p class="text-xs font-semibold text-slate-500">Halaman {{ page }} dari {{ totalPages }} &bull; {{ total }} stiker</p>
          <div class="flex items-center gap-2">
            <ui-button variant="slate" tone="soft" :icon="ChevronLeft" :disabled="page <= 1 || listLoading" @click="page--">Sebelumnya</ui-button>
            <ui-button variant="slate" tone="soft" :disabled="page >= totalPages || listLoading" @click="page++">Berikutnya</ui-button>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Modal -->
  <label-create-modal v-if="item" v-model="isCreateOpen" :item="item" @created="onCreated" />
  <label-reason-modal v-model="isReasonOpen" :mode="reasonMode" :sticker="reasonTarget" :loading="reasonLoading" @confirm="onReasonConfirm" />
  <label-preview-modal v-model="isPreviewOpen" :sticker="previewTarget" :kind="config.kind" :width-mm="config.widthMm" :height-mm="config.heightMm" />

  <!-- Lembar cetak (tersembunyi di layar) -->
  <label-print-sheet v-if="printQueue.length" :stickers="printQueue" :kind="config.kind" :width-mm="config.widthMm" :height-mm="config.heightMm" />
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from "vue";
import { toast } from "vue-sonner";
import { ArrowLeft, Printer, Search, Tag, ChevronLeft, Eye } from "@lucide/vue";
import { useApi } from "~/composable/useApi";
import { usePagination } from "~/composable/usePagination";
import { useLabelConfig } from "~/composable/useLabelConfig";
import { errorMessage } from "~/composable/useErrorMessage";
import type { MaterialItemRow, Paginated, StickerRow, StickerView } from "~/types/labelTypes";

useHead({ title: "Detail Material Item" });

const route = useRoute();
const api = useApi();
const { config } = useLabelConfig();

const itemId = computed(() => Number(route.params.id));
const item = ref<MaterialItemRow | null>(null);
const itemLoading = ref(false);

/* ---------- Daftar stiker (berhalaman + filter) ---------- */
const stickers = ref<StickerRow[]>([]);
const listLoading = ref(false);
const { page, pageSize, total, totalPages, applyMeta, reset } = usePagination(20);

const search = ref("");
const appliedSearch = ref(""); // search yang sudah di-debounce
const statusFilter = ref("ALL");
const dateFrom = ref("");
const dateTo = ref("");

const statusOptions = [
  { label: "Semua Status", value: "ALL" },
  { label: "Printed", value: "PRINTED" },
  { label: "Void", value: "VOID" },
];

const itemInfo = computed(() =>
  item.value
    ? [
        { label: "Product Name", value: item.value.productName },
        { label: "Spec", value: item.value.spec },
        { label: "Berat Standar", value: `${formatNumber(item.value.weight)} kg` },
        { label: "Panjang Standar", value: `${formatNumber(item.value.length)} m` },
        { label: "Manufacturer", value: item.value.manufacturer },
      ]
    : [],
);

const fetchItem = async () => {
  itemLoading.value = true;
  try {
    item.value = await api<MaterialItemRow>(`/material-item/${itemId.value}`);
  } catch (err: any) {
    console.error("Gagal memuat material item:", err);
    toast?.error("Gagal Memuat Material Item", { description: errorMessage(err, "Material item tidak ditemukan atau terjadi kesalahan server.") });
    await navigateTo("/label");
  } finally {
    itemLoading.value = false;
  }
};

const fetchStickers = async () => {
  listLoading.value = true;
  try {
    const res = await api<Paginated<StickerRow>>("/sticker", {
      query: {
        materialItemId: itemId.value,
        page: page.value,
        limit: pageSize.value,
        search: appliedSearch.value || undefined,
        status: statusFilter.value !== "ALL" ? statusFilter.value : undefined,
        dateFrom: dateFrom.value || undefined,
        dateTo: dateTo.value || undefined,
      },
    });
    stickers.value = res.data;
    applyMeta(res.meta);
  } catch (err: any) {
    console.error("Gagal memuat daftar stiker:", err);
    toast?.error("Gagal Memuat Daftar Stiker", { description: errorMessage(err, "Terjadi kesalahan saat mengambil daftar stiker.") });
  } finally {
    listLoading.value = false;
  }
};

/** Kembali ke halaman 1 lalu muat ulang (bila sudah di halaman 1, perubahan page tidak memicu muat ulang). */
const reload = () => {
  if (page.value !== 1) reset();
  else fetchStickers();
};

// Debounce pencarian Lot No.
let searchTimer: ReturnType<typeof setTimeout> | undefined;
watch(search, (v) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => (appliedSearch.value = v.trim()), 300);
});
watch([appliedSearch, statusFilter, dateFrom, dateTo], reload);
watch(page, fetchStickers);

onMounted(async () => {
  await fetchItem();
  if (item.value) await fetchStickers();
});
onBeforeUnmount(() => clearTimeout(searchTimer));

/* ---------- Cetak lewat dialog print browser ---------- */
const printQueue = ref<StickerView[]>([]);

const printStickers = async (list: StickerView[]) => {
  printQueue.value = list;
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 150)); // beri waktu SVG kode selesai dirender
  window.addEventListener("afterprint", () => (printQueue.value = []), { once: true });
  window.print();
};

/* ---------- Buat stiker ---------- */
const isCreateOpen = ref(false);

const onCreated = async (created: StickerRow[]) => {
  const first = created[0]?.lotNo;
  const last = created[created.length - 1]?.lotNo;
  toast?.success(`${created.length} Stiker Dibuat`, {
    description: created.length > 1 ? `Lot ${first} s.d. ${last}` : `Lot ${first}`,
  });
  reload();
  await printStickers(created);
};

/* ---------- Reprint & void ---------- */
const isReasonOpen = ref(false);
const reasonMode = ref<"reprint" | "void">("reprint");
const reasonTarget = ref<StickerRow | null>(null);
const reasonLoading = ref(false);

const openReason = (mode: "reprint" | "void", sticker: StickerRow) => {
  reasonMode.value = mode;
  reasonTarget.value = sticker;
  isReasonOpen.value = true;
};

const onReasonConfirm = async (reason: string) => {
  if (!reasonTarget.value) return;
  reasonLoading.value = true;
  try {
    const updated = await api<StickerRow>(`/sticker/${reasonTarget.value.id}/${reasonMode.value}`, {
      method: "POST",
      body: { reason },
    });
    isReasonOpen.value = false;
    await fetchStickers();

    if (reasonMode.value === "reprint") {
      toast?.success("Cetak Ulang", { description: `Stiker ${updated.lotNo} dicetak ulang (Lot No. tetap).` });
      await printStickers([updated]);
    } else {
      toast?.success("Stiker Di-void", { description: `Stiker ${updated.lotNo} telah dibatalkan.` });
    }
  } catch (err: any) {
    console.error("Gagal memproses stiker:", err);
    toast?.error("Gagal Memproses Stiker", { description: errorMessage(err, "Terjadi kesalahan saat memproses stiker.") });
  } finally {
    reasonLoading.value = false;
  }
};

/* ---------- Preview stiker ---------- */
const isPreviewOpen = ref(false);
const previewTarget = ref<StickerRow | null>(null);

const openPreview = (sticker: StickerRow) => {
  previewTarget.value = sticker;
  isPreviewOpen.value = true;
};

/* ---------- Format ---------- */
const formatNumber = (n: number) => Number(n).toLocaleString("id-ID", { minimumFractionDigits: 0, maximumFractionDigits: 2 });

const formatDateTime = (iso: string) => new Date(iso).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" });
</script>
