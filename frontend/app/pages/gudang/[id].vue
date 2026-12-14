<template>
  <div class="max-w-7xl mx-auto space-y-6 md:space-y-8 px-2 md:px-0">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative z-20">
      <page-header :title="receipt ? (receipt.receiptNo ?? `Penerimaan #${receipt.id}`) : 'Detail Penerimaan'" :subtitle="receipt ? `${receipt.materialCode} • ${receipt.productName}` : 'Memuat data...'" />
      <div class="flex items-center gap-2">
        <ui-button variant="slate" tone="soft" :icon="ArrowLeft" @click="navigateTo('/gudang')">Daftar Penerimaan</ui-button>
        <ui-button variant="brand-navy" :icon="PackageCheck" @click="navigateTo('/gudang/terima')">Terima Barang</ui-button>
      </div>
    </div>

    <loading-panel-table v-if="loading && !receipt" message="Memuat detail penerimaan..." />

    <template v-else-if="receipt">
      <!-- Ringkasan -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div v-for="info in summary" :key="info.label" class="bg-white rounded-2xl px-4 py-3 border border-white/60">
          <p class="text-[10px] font-bold text-slate-400 tracking-widest uppercase">{{ info.label }}</p>
          <p class="mt-1 text-sm font-bold text-slate-700 truncate">{{ info.value }}</p>
        </div>
        <div v-if="receipt.note" class="col-span-2 md:col-span-4 rounded-xl bg-white border border-white/60 px-4 py-2.5 text-xs font-semibold text-slate-600">Catatan: {{ receipt.note }}</div>
      </div>

      <!-- Bal -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div v-for="b in receipt.bales" :key="b.id" class="bg-white rounded-2xl border border-white/60 shadow-sm p-4 md:p-5 space-y-3" :class="b.status === 'CANCELLED' ? 'opacity-70' : ''">
          <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span class="text-sm font-black text-slate-800">Bal {{ b.baleNo }}</span>
            <span class="font-mono text-[11px] font-bold text-slate-400">{{ b.code ?? `#${b.id}` }}</span>
            <span class="rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider" :class="statusClass(b.status)">{{ statusText(b.status) }}</span>
            <span v-if="b.outOfRange" class="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-700">Jumlah dikonfirmasi</span>
            <span class="ml-auto text-xs font-bold text-slate-600">{{ b.rollCount }} roll</span>
          </div>

          <div class="space-y-2">
            <div v-for="g in groupByWinder(b.lotNos)" :key="g.key" class="flex flex-wrap items-center gap-1.5">
              <span class="mr-1 font-mono text-[11px] font-bold text-slate-500">{{ g.key }}</span>
              <span v-for="r in g.rolls" :key="r.lotNo" class="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-700" :title="r.lotNo">{{ r.suffix }}</span>
            </div>
          </div>

          <p v-if="b.status === 'CANCELLED'" class="rounded-xl bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">Dibatalkan {{ b.cancelledAt ? formatDateTime(b.cancelledAt) : "" }} oleh {{ b.cancelledBy ?? "-" }}: {{ b.cancelReason }}</p>

          <div v-if="b.status === 'IN_STOCK'" class="flex justify-end pt-1">
            <ui-button variant="rose" tone="soft" :icon="Ban" @click="openCancel(b)">Batalkan Bal</ui-button>
          </div>
        </div>
      </div>
    </template>

    <bale-cancel-modal v-model="isCancelOpen" :bale="cancelTarget" :loading="cancelLoading" @confirm="onCancelConfirm" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { toast } from "vue-sonner";
import { ArrowLeft, Ban, PackageCheck } from "@lucide/vue";
import { useApi } from "~/composable/useApi";
import { errorMessage } from "~/composable/useErrorMessage";
import { groupByWinder } from "~/composable/useWinderGroups";
import type { BaleRow, BaleStatus, ReceiptDetail } from "~/types/warehouseTypes";

useHead({ title: "Detail Penerimaan" });

const api = useApi();
const route = useRoute();

const receiptId = computed(() => Number(route.params.id));
const receipt = ref<ReceiptDetail | null>(null);
const loading = ref(false);

const fetchReceipt = async () => {
  loading.value = true;
  try {
    receipt.value = await api<ReceiptDetail>(`/warehouse/receipts/${receiptId.value}`);
  } catch (err: any) {
    console.error("Gagal memuat penerimaan:", err);
    toast?.error("Gagal Memuat Penerimaan", { description: errorMessage(err, "Penerimaan tidak ditemukan atau terjadi kesalahan server.") });
    await navigateTo("/gudang");
  } finally {
    loading.value = false;
  }
};

onMounted(fetchReceipt);

const summary = computed(() => {
  const r = receipt.value;
  if (!r) return [];
  return [
    { label: "Waktu Terima", value: formatDateTime(r.createdAt) },
    { label: "Penerima", value: r.receivedBy ?? "-" },
    { label: "Jumlah Bal", value: String(r.baleCount) },
    { label: "Jumlah Roll", value: String(r.rollCount) },
  ];
});

const statusText = (s: BaleStatus) => ({ IN_STOCK: "Di Gudang", SHIPPED: "Dikirim", CANCELLED: "Dibatalkan" })[s];
const statusClass = (s: BaleStatus) => ({ IN_STOCK: "bg-emerald-100 text-emerald-700", SHIPPED: "bg-slate-200 text-slate-600", CANCELLED: "bg-rose-100 text-rose-700" })[s];

/* ---------- Batalkan bal ---------- */
const isCancelOpen = ref(false);
const cancelTarget = ref<BaleRow | null>(null);
const cancelLoading = ref(false);

const openCancel = (bale: BaleRow) => {
  cancelTarget.value = bale;
  isCancelOpen.value = true;
};

const onCancelConfirm = async (reason: string) => {
  if (!cancelTarget.value) return;
  cancelLoading.value = true;
  try {
    await api(`/warehouse/bales/${cancelTarget.value.id}/cancel`, { method: "POST", body: { reason } });
    isCancelOpen.value = false;
    await fetchReceipt();
    toast?.success("Bal Dibatalkan", { description: "Roll dalam bal kembali menjadi belum masuk gudang." });
  } catch (err: any) {
    console.error("Gagal membatalkan bal:", err);
    toast?.error("Gagal Membatalkan Bal", { description: errorMessage(err, "Terjadi kesalahan saat membatalkan bal.") });
  } finally {
    cancelLoading.value = false;
  }
};

const formatDateTime = (iso: string) => new Date(iso).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" });
</script>
