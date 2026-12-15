<template>
  <div class="max-w-4xl mx-auto space-y-6 md:space-y-8 px-2 md:px-0">
    <!-- Header -->
    <page-header title="Cari Lot" subtitle="Telusuri posisi satu roll: label, gudang, dan pengiriman" />

    <div class="space-y-4 md:space-y-6">
      <div class="bg-white backdrop-blur-xl rounded-2xl border border-white/60 shadow-sm p-4 md:p-6 space-y-3">
        <div class="flex items-center gap-2">
          <div class="flex-1">
            <ui-input v-model="query" type="text" :icon="ScanBarcode" placeholder="Lot No. (mis. 216112-22010-102) atau hasil scan: Material Code + Lot No." @keyup.enter="search" />
          </div>
          <ui-button variant="blue" :icon="Search" :class="!query.trim() || loading ? 'opacity-60 pointer-events-none' : ''" :disabled="!query.trim() || loading" @click="search">{{ loading ? "Mencari..." : "Telusuri" }}</ui-button>
        </div>
  
        <!-- <ui-alert :icon="InfoIcon" variant="blue" description="Lot No. bisa dipakai lebih dari satu material. Bila muncul pesan ambigu, ketik 'Material Code Lot No.' (dipisah spasi)." /> -->
        <p class="text-[11px] font-semibold text-slate-400">Lot No. bisa dipakai lebih dari satu material. Bila muncul pesan ambigu, ketik "Material Code Lot No." (dipisah spasi).</p>
      </div>
  
      <ui-alert v-if="errorText" :icon="TriangleAlert" variant="amber" :description="errorText" />
  
      <template v-if="result">
        <!-- Posisi sekarang -->
        <div class="bg-white rounded-2xl border border-white/60 shadow-sm px-4 py-4 md:px-6 flex flex-wrap items-center gap-x-4 gap-y-2">
          <span class="font-mono text-base font-black text-slate-800">{{ result.sticker.lotNo }}</span>
          <span class="text-xs font-semibold text-slate-500">{{ result.sticker.materialCode }} &bull; {{ result.sticker.productName }}</span>
          <ui-badge class="ml-auto" :variant="position.variant" tone="solid">{{ position.text }}</ui-badge>
        </div>
  
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <!-- 1. Label -->
          <div class="bg-white rounded-2xl border border-white/60 shadow-sm p-4 md:p-5 space-y-2 text-xs">
            <p class="text-[10px] font-black tracking-widest uppercase text-slate-400">1. Label</p>
            <p class="font-bold text-slate-800">Tercetak {{ formatDateTime(result.sticker.createdAt) }}</p>
            <p class="font-medium text-slate-600">PIC: {{ result.sticker.picName }}</p>
            <p class="font-medium text-slate-600">Mesin: {{ result.sticker.machineCode ?? "-" }}</p>
            <p class="font-medium text-slate-600">Hole: {{ result.sticker.hole ?? "-" }} &bull; Joint: {{ result.sticker.addition ?? "-" }}</p>
            <p class="font-medium text-slate-600">Dicetak {{ result.sticker.printCount }}x</p>
            <p v-if="result.sticker.status === 'VOID'" class="font-bold text-rose-600">Void{{ result.sticker.voidReason ? `: ${result.sticker.voidReason}` : "" }}</p>
          </div>
  
          <!-- 2. Gudang -->
          <div class="bg-white rounded-2xl border border-white/60 shadow-sm p-4 md:p-5 space-y-2 text-xs">
            <p class="text-[10px] font-black tracking-widest uppercase text-slate-400">2. Gudang</p>
            <template v-if="result.bale && result.receipt">
              <p class="font-bold text-slate-800">Masuk {{ formatDateTime(result.receipt.createdAt) }}</p>
              <p class="font-medium text-slate-600">Penerima: {{ result.receipt.receivedBy ?? "-" }}</p>
              <p class="font-medium text-slate-600">Bal: <span class="font-mono font-bold">{{ result.bale.code ?? `#${result.bale.id}` }}</span> ({{ result.bale.rollCount }} roll)</p>
              <button type="button" class="font-bold text-brand-navy hover:underline" @click="navigateTo(`/gudang/${result.receipt.id}`)">Buka penerimaan {{ result.receipt.receiptNo }}</button>
            </template>
            <p v-else class="font-semibold text-slate-400">Belum masuk gudang.</p>
          </div>
  
          <!-- 3. Pengiriman -->
          <div class="bg-white rounded-2xl border border-white/60 shadow-sm p-4 md:p-5 space-y-2 text-xs">
            <p class="text-[10px] font-black tracking-widest uppercase text-slate-400">3. Pengiriman</p>
            <template v-if="result.packing">
              <p class="font-bold text-slate-800">
                <span class="font-mono">{{ result.packing.listNo }}</span>
                <ui-badge class="ml-2" :variant="PACKING_VARIANT[result.packing.status]" tone="solid">{{ PACKING_TEXT[result.packing.status] }}</ui-badge>
              </p>
              <p class="font-medium text-slate-600">Invoice: {{ result.packing.invoiceNo ?? "-" }}</p>
              <p class="font-medium text-slate-600">PO: {{ result.packing.poNo ?? "-" }}</p>
              <p class="font-medium text-slate-600">Container: {{ result.packing.containerNo ?? "-" }}</p>
              <p class="font-medium text-slate-600">Tanggal kirim: {{ formatDate(result.packing.deliveryDate) }}</p>
              <button type="button" class="font-bold text-brand-navy hover:underline" @click="navigateTo(`/packing-list/${result.packing.id}`)">Buka packing list</button>
            </template>
            <p v-else class="font-semibold text-slate-400">Belum masuk packing list.</p>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { Info, InfoIcon, ScanBarcode, Search, TriangleAlert } from "@lucide/vue";
import { useApi } from "~/composable/useApi";
import { errorMessage } from "~/composable/useErrorMessage";
import type { TraceResult } from "~/types/packingTypes";

useHead({ title: "Cari Lot" });

const api = useApi();

const query = ref("");
const loading = ref(false);
const result = ref<TraceResult | null>(null);
const errorText = ref("");

const PACKING_VARIANT = { DRAFT: "amber", FINAL: "emerald", CANCELLED: "rose" } as const;
const PACKING_TEXT = { DRAFT: "Draft", FINAL: "Final", CANCELLED: "Dibatalkan" } as const;

/** Ringkasan posisi roll untuk badge di atas. */
const position = computed(() => {
  const s = result.value?.sticker;
  if (!s) return { text: "", variant: "slate" as const };
  if (s.status === "VOID") return { text: "Void", variant: "rose" as const };
  if (s.stockStatus === "SHIPPED") return { text: "Dikirim", variant: "emerald" as const };
  if (s.stockStatus === "IN_STOCK") return { text: result.value?.packing ? "Di Gudang (dalam draft packing list)" : "Di Gudang", variant: "emerald" as const };
  return { text: "Belum masuk gudang", variant: "slate" as const };
});

const search = async () => {
  const raw = query.value.trim();
  if (!raw || loading.value) return;

  // Hasil pindai berformat "<Material Code> <Lot No.>"; satu token dianggap Lot No.
  const tokens = raw.split(/\s+/);
  const lotNo = tokens[tokens.length - 1] ?? raw;
  const materialCode = tokens.length === 2 ? tokens[0] : undefined;

  loading.value = true;
  errorText.value = "";
  try {
    result.value = await api<TraceResult>("/packing/trace", { query: { lotNo, materialCode } });
  } catch (err: any) {
    result.value = null;
    errorText.value = errorMessage(err, "Lot No. tidak ditemukan.");
  } finally {
    loading.value = false;
  }
};

const formatDateTime = (iso: string) => new Date(iso).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" });
const formatDate = (d: string | null) => (d ? new Date(`${d}T00:00:00`).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) : "-");
</script>
