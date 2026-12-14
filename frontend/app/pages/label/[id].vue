<template>
  <div class="max-w-7xl mx-auto space-y-6 md:space-y-8 px-2 md:px-0">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative z-20">
      <div class="space-y-2 min-w-0">
        <!-- <NuxtLink to="/label" class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-brand-navy transition-colors">
          <ArrowLeft class="w-3.5 h-3.5" />
          Kembali ke daftar material item
        </NuxtLink> -->
        <page-header :title="item ? item.materialCode : 'Detail Material Item'" :subtitle="item ? `${item.productName} • ${item.spec}` : 'Memuat data...'" />
      </div>

      <ui-button variant="brand-navy" :icon="Printer" :disabled="!item || !item.isActive" @click="isCreateOpen = true">Buat Stiker</ui-button>
    </div>

    <div class="space-y-4 md:space-y-6">
      <!-- Info material item -->
      <loading-panel-table v-if="itemLoading" message="Memuat data material item..." />

      <div v-else-if="item" class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div v-for="info in itemInfo" :key="info.label" class="bg-brand-blue rounded-2xl px-4 py-3">
          <p class="text-[10px] font-bold text-slate-200 tracking-widest uppercase">{{ info.label }}</p>
          <p class="mt-1 text-sm font-bold text-white truncate">{{ info.value }}</p>
        </div>

        <div class="col-span-2 md:col-span-5 flex items-center gap-2 rounded-xl bg-white border border-white/60 px-4 py-2.5 text-xs font-semibold text-slate-600">
          <span class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-slate-300 text-slate-800" :style="{ backgroundColor: item.paperColor }">
            <span v-if="item.paperSymbol" class="inline-flex h-3.5 w-3.5 [&>svg]:h-full [&>svg]:w-full" v-html="symbolMarkup(item.paperSymbol)"></span>
          </span>
          <span>
            Legenda pada label: <strong>{{ item.paperColorName }}</strong>
          </span>
          <span v-if="!item.isActive" class="ml-auto rounded-full bg-rose-100 px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-rose-700">Material item nonaktif</span>
        </div>
      </div>

      <!-- Daftar stiker -->
      <div v-if="item" class="bg-white backdrop-blur-xl rounded-2xl border border-white/60 shadow-sm w-full min-w-0 overflow-hidden">
        <loading-panel-table v-if="listLoading && bundles.length === 0" message="Memuat daftar stiker..." />

        <empty-state-table v-else-if="bundles.length === 0" :icon="Tag" message="Belum ada stiker yang cocok." description='Gunakan tombol "Buat Stiker" untuk membuat stiker baru.' />

        <div v-else>
          <!-- Filter daftar stiker -->
          <div v-if="item" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4">
            <ui-input v-model="search" type="text" :icon="Search" placeholder="Cari Lot No...." />
            <ui-select v-model="statusFilter" :options="statusOptions" />
            <input v-model="dateFrom" type="date" aria-label="Dari tanggal" class="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700" />
            <input v-model="dateTo" type="date" aria-label="Sampai tanggal" class="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700" />
          </div>

          <!-- Aksi massal untuk stiker yang dicentang -->
          <div v-if="selectedStickers.length > 0" class="mx-4 mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-2.5 text-xs font-semibold text-slate-700">
            <span><strong>{{ selectedStickers.length }}</strong> stiker dipilih</span>
            <ui-button variant="brand-navy" tone="solid" :icon="Printer" @click="openReason('reprint', selectedStickers)">Cetak Ulang Terpilih</ui-button>
            <button type="button" class="font-bold text-brand-navy hover:underline" @click="selectedIds.clear()">Batal pilih</button>
          </div>

          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-slate-100 text-xs">
              <thead class="sticky top-0 z-10 bg-brand-blue backdrop-blur-md text-white text-[11px] uppercase font-bold tracking-wider shadow-[0_1px_0_rgba(15,23,42,.05)]">
                <tr>
                  <th class="px-3 md:px-5 py-3 md:py-4 text-left w-10">
                    <input type="checkbox" class="h-4 w-4 rounded border-slate-300 accent-brand-navy" aria-label="Pilih semua stiker yang bisa dicetak ulang" :checked="allSelected" :indeterminate="someSelected" :disabled="allPrintable.length === 0" @change="toggleAll" />
                  </th>
                  <th class="px-3 md:px-5 py-3 md:py-4 text-left w-12">No</th>
                  <th class="px-3 md:px-5 py-3 md:py-4 text-left">Lot No.</th>
                  <th class="px-3 md:px-5 py-3 md:py-4 text-left">PIC</th>
                  <th class="px-3 md:px-5 py-3 md:py-4 text-center">Hole</th>
                  <th class="px-3 md:px-5 py-3 md:py-4 text-center">Addition</th>
                  <th class="px-3 md:px-5 py-3 md:py-4 text-left whitespace-nowrap">Waktu Cetak</th>
                  <th class="px-3 md:px-5 py-3 md:py-4 text-center">Dicetak</th>
                  <th class="px-3 md:px-5 py-3 md:py-4 text-center">Status</th>
                  <th class="px-3 md:px-5 py-3 md:py-4 text-center">Gudang</th>
                  <th class="px-3 md:px-5 py-3 md:py-4 text-center w-72">Aksi Kontrol</th>
                </tr>
              </thead>
              <tbody v-for="b in bundles" :key="b.key" class="divide-y divide-slate-50 text-slate-600">
                <!-- Header winder roll (satu kali cetak); stiker lama tanpa batchId tampil tanpa header -->
                <tr v-if="b.batchId" class="bg-slate-50/80 cursor-pointer hover:bg-slate-100/70 transition-colors" @click="toggleBundle(b.key)">
                  <td colspan="11" class="px-3 md:px-5 py-2.5">
                    <div class="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                      <input type="checkbox" class="h-4 w-4 rounded border-slate-300 accent-brand-navy" aria-label="Pilih semua stiker winder roll ini" :checked="bundleAllSelected(b)" :disabled="bundlePrintable(b).length === 0" @click.stop @change="toggleBundleSelection(b)" />
                      <component :is="isCollapsed(b.key) ? ChevronRight : ChevronDown" class="w-4 h-4 text-slate-400 shrink-0" />
                      <span class="font-mono font-bold text-slate-800">{{ lotRange(b) }}</span>
                      <ui-badge variant="emerald" tone="solid">{{ b.count }} stiker</ui-badge>
                      <ui-badge v-if="b.voidCount" variant="slate" tone="solid">{{ b.voidCount }} void</ui-badge>
                      <span class="text-[11px] font-semibold text-slate-500">Mesin {{ b.machineCode ?? "-" }} &bull; Lot {{ b.lotBatch ?? "-" }} &bull; Winder {{ pad3(b.winderNo) }} &bull; Slitter {{ b.slitterNo ?? "-" }}</span>
                      <span class="ml-auto whitespace-nowrap text-[11px] font-semibold text-slate-400">{{ b.picName }} &bull; {{ formatDateTime(b.createdAt) }}</span>
                      <ui-button variant="blue" tone="solid" :disabled="bundlePrintable(b).length === 0" @click.stop="openReason('reprint', bundlePrintable(b))">Cetak Ulang Semua</ui-button>
                    </div>
                  </td>
                </tr>

                <template v-if="!b.batchId || !isCollapsed(b.key)">
                  <tr v-for="(s, idx) in b.stickers" :key="s.id" class="bg-white hover:bg-slate-50/50 transition-colors" :class="{ 'opacity-60': s.status === 'VOID' }">
                    <td class="px-3 md:px-5 py-3 md:py-4">
                      <input type="checkbox" class="h-4 w-4 rounded border-slate-300 accent-brand-navy" aria-label="Pilih stiker" :checked="selectedIds.has(s.id)" :disabled="s.status === 'VOID'" @change="toggleOne(s)" />
                    </td>
                    <td class="px-3 md:px-5 py-3 md:py-4 font-semibold text-slate-400">{{ idx + 1 }}</td>
                    <td class="px-3 md:px-5 py-3 md:py-4 font-bold text-slate-800 font-mono" :class="{ 'line-through': s.status === 'VOID' }">{{ s.lotNo }}</td>
                    <td class="px-3 md:px-5 py-3 md:py-4 font-medium">{{ s.picName }}</td>
                    <td class="px-3 md:px-5 py-3 md:py-4 text-center tabular-nums">{{ s.hole ?? "-" }}</td>
                    <td class="px-3 md:px-5 py-3 md:py-4 text-center tabular-nums">{{ s.addition ?? "-" }}</td>
                    <td class="px-3 md:px-5 py-3 md:py-4 font-medium whitespace-nowrap">{{ formatDateTime(s.createdAt) }}</td>
                    <td class="px-3 md:px-5 py-3 md:py-4 text-center tabular-nums">{{ s.printCount }}x</td>
                    <td class="px-3 md:px-5 py-3 md:py-4 text-center">
                      <ui-badge :variant="s.status === 'VOID' ? 'slate' : 'emerald'" tone="solid">{{ s.status === "VOID" ? "Void" : "Printed" }}</ui-badge>
                    </td>
                    <td class="px-3 md:px-5 py-3 md:py-4 text-center text-[11px] font-bold" :class="s.stockStatus === 'IN_STOCK' ? 'text-emerald-600' : s.stockStatus === 'SHIPPED' ? 'text-slate-500' : 'text-slate-400'">
                      {{ s.stockStatus === "IN_STOCK" ? "Di Gudang" : s.stockStatus === "SHIPPED" ? "Dikirim" : "Belum" }}
                    </td>
                    <td class="px-3 md:px-5 py-3 md:py-4 text-center">
                      <div class="flex items-center justify-center gap-1">
                        <ui-button variant="brand-blue" tone="solid" @click="openPreview(s)">Preview</ui-button>
                        <ui-button variant="blue" tone="solid" :disabled="s.status === 'VOID'" @click="openReason('reprint', [s])">Cetak Ulang</ui-button>
                        <ui-button variant="rose" tone="solid" :disabled="s.status === 'VOID' || s.stockStatus !== 'PENDING'" :title="s.stockStatus !== 'PENDING' ? 'Sudah masuk gudang: batalkan bal-nya dulu' : ''" @click="openReason('void', [s])">Void</ui-button>
                      </div>
                    </td>
                  </tr>
                </template>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Paginasi -->
        <div v-if="bundles.length > 0" class="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100 px-4 md:px-5 py-3">
          <p class="text-xs font-semibold text-slate-500">Halaman {{ page }} dari {{ totalPages }} &bull; {{ total }} winder roll</p>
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
  <label-reason-modal v-model="isReasonOpen" :mode="reasonMode" :stickers="reasonTargets" :loading="reasonLoading" @confirm="onReasonConfirm" />
  <label-preview-modal v-model="isPreviewOpen" :sticker="previewTarget" :kind="config.kind" :mode="config.mode" :width-mm="size.widthMm" :height-mm="size.heightMm" />

  <!-- Lembar cetak (tersembunyi di layar) -->
  <label-print-sheet v-if="printQueue.length" :stickers="printQueue" :reprint="printAsReprint" :kind="config.kind" :mode="config.mode" :orientation="config.orientation" :width-mm="size.widthMm" :height-mm="size.heightMm" />
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from "vue";
import { toast } from "vue-sonner";
import { ArrowLeft, Printer, Search, Tag, ChevronLeft, ChevronRight, ChevronDown, Eye } from "@lucide/vue";
import { useApi } from "~/composable/useApi";
import { usePagination } from "~/composable/usePagination";
import { useLabelConfig } from "~/composable/useLabelConfig";
import { symbolMarkup } from "~/composable/labelSymbols";
import { errorMessage } from "~/composable/useErrorMessage";
import type { MaterialItemRow, Paginated, StickerBundle, StickerRow, StickerView } from "~/types/labelTypes";

useHead({ title: "Detail Material Item" });

const route = useRoute();
const api = useApi();
const { config, size } = useLabelConfig();

const itemId = computed(() => Number(route.params.id));
const item = ref<MaterialItemRow | null>(null);
const itemLoading = ref(false);

/* ---------- Daftar stiker (berhalaman + filter) ---------- */
const bundles = ref<StickerBundle[]>([]);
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
        // { label: "Manufacturer", value: item.value.manufacturer },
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
    const res = await api<Paginated<StickerBundle>>("/sticker/bundles", {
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
    bundles.value = res.data;
    selectedIds.value.clear();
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

/* ---------- Winder roll (satu cetakan): lipat/buka & ringkasan ---------- */
const collapsedKeys = ref(new Set<string>());
const isCollapsed = (key: string) => collapsedKeys.value.has(key);
const toggleBundle = (key: string) => {
  if (collapsedKeys.value.has(key)) collapsedKeys.value.delete(key);
  else collapsedKeys.value.add(key);
};

/** Rentang Lot No. satu winder roll, mis. "216121-01001-101 s.d. 104" (3 digit terakhir = slitter + width). */
const lotRange = (b: StickerBundle) => {
  const first = b.stickers[0];
  const last = b.stickers[b.stickers.length - 1];
  if (!first) return "";
  return last && last !== first ? `${first.lotNo} s.d. ${last.lotNo.slice(-3)}` : first.lotNo;
};

const pad3 = (n: number | null) => (n == null ? "-" : String(n).padStart(3, "0"));

/* ---------- Cetak lewat dialog print browser ---------- */
const printQueue = ref<StickerView[]>([]);
/** true = yang sedang dicetak adalah cetak ulang: label diberi pita REPRINT. */
const printAsReprint = ref(false);

const printStickers = async (list: StickerView[], reprint = false) => {
  printAsReprint.value = reprint;
  printQueue.value = list;
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 150)); // beri waktu SVG kode selesai dirender
  window.addEventListener(
    "afterprint",
    () => {
      printQueue.value = [];
      printAsReprint.value = false;
    },
    { once: true },
  );
  window.print();
};

/* ---------- Pilih banyak stiker (checkbox) untuk cetak ulang ---------- */
const selectedIds = ref(new Set<number>());

/** Hanya stiker yang belum void yang bisa dicetak ulang. */
const isPrintable = (s: StickerRow) => s.status !== "VOID";
const allPrintable = computed(() => bundles.value.flatMap((b) => b.stickers).filter(isPrintable));
const selectedStickers = computed(() => allPrintable.value.filter((s) => selectedIds.value.has(s.id)));
const allSelected = computed(() => allPrintable.value.length > 0 && selectedStickers.value.length === allPrintable.value.length);
const someSelected = computed(() => selectedStickers.value.length > 0 && !allSelected.value);

const toggleOne = (s: StickerRow) => {
  if (selectedIds.value.has(s.id)) selectedIds.value.delete(s.id);
  else selectedIds.value.add(s.id);
};
const toggleAll = () => {
  if (allSelected.value) selectedIds.value.clear();
  else allPrintable.value.forEach((s) => selectedIds.value.add(s.id));
};

const bundlePrintable = (b: StickerBundle) => b.stickers.filter(isPrintable);
const bundleAllSelected = (b: StickerBundle) => {
  const list = bundlePrintable(b);
  return list.length > 0 && list.every((s) => selectedIds.value.has(s.id));
};
const toggleBundleSelection = (b: StickerBundle) => {
  const list = bundlePrintable(b);
  if (bundleAllSelected(b)) list.forEach((s) => selectedIds.value.delete(s.id));
  else list.forEach((s) => selectedIds.value.add(s.id));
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
const reasonTargets = ref<StickerRow[]>([]);
const reasonLoading = ref(false);

/** Cetak ulang boleh banyak stiker sekaligus (satu kelompok atau hasil centang); void selalu satu stiker. */
const openReason = (mode: "reprint" | "void", stickers: StickerRow[]) => {
  if (stickers.length === 0) return;
  reasonMode.value = mode;
  reasonTargets.value = stickers;
  isReasonOpen.value = true;
};

const onReasonConfirm = async (reason: string) => {
  const targets = reasonTargets.value;
  if (targets.length === 0) return;
  reasonLoading.value = true;
  try {
    if (reasonMode.value === "reprint") {
      const updated = await api<StickerRow[]>("/sticker/reprint", {
        method: "POST",
        body: { ids: targets.map((s) => s.id), reason },
      });
      isReasonOpen.value = false;
      selectedIds.value.clear();
      await fetchStickers();
      toast?.success("Cetak Ulang", {
        description: updated.length > 1 ? `${updated.length} stiker dicetak ulang (Lot No. tetap).` : `Stiker ${updated[0]?.lotNo} dicetak ulang (Lot No. tetap).`,
      });
      await printStickers(updated, true);
    } else {
      const target = targets[0];
      if (!target) return;
      const updated = await api<StickerRow>(`/sticker/${target.id}/void`, { method: "POST", body: { reason } });
      isReasonOpen.value = false;
      await fetchStickers();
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