<template>
  <div class="max-w-7xl mx-auto space-y-6 md:space-y-8 px-2 md:px-0">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative z-20">
      <page-header :title="detail ? (detail.listNo ?? `Packing List #${detail.id}`) : 'Packing List'" :subtitle="detail ? `${detail.materialCode} • ${detail.productName}` : 'Memuat data...'" />
      <div class="flex flex-wrap items-center gap-2">
        <ui-badge v-if="detail" :variant="STATUS_VARIANT[detail.status]" tone="solid">{{ STATUS_TEXT[detail.status] }}</ui-badge>
        <ui-button variant="slate" tone="solid" :icon="ArrowLeft" @click="navigateTo('/packing-list')">Daftar</ui-button>
        <ui-button v-if="detail && !isCancelled && detail.baleCount > 0" variant="brand-navy" :icon="Printer" @click="printList">Cetak</ui-button>
      </div>
    </div>

    <div class="space-y-4 md:space-y-6">
      <loading-panel-table v-if="loading && !detail" message="Memuat packing list..." />
  
      <template v-else-if="detail">
        <!-- Info pembatalan -->
        <ui-alert v-if="isCancelled" variant="rose" tone="solid" :icon="InfoIcon">
          <template  #description>
            Dibatalkan {{ detail.cancelledAt ? formatDateTime(detail.cancelledAt) : "" }} oleh {{ detail.cancelledBy ?? "-" }}: {{ detail.cancelReason }}
            <p v-if="detail.snapshotBales?.length">Berisi {{ detail.snapshotBales.length }} bal saat dibatalkan: {{ detail.snapshotBales.map((b) => `${b.code ?? "-"} (${b.rollCount} roll)`).join(", ") }}.</p>
          </template>
        </ui-alert>
  
        <!-- Header dokumen -->
        <div class="bg-white backdrop-blur-xl rounded-2xl border border-white/60 shadow-sm p-4 md:p-6 space-y-4">
          <div class="flex items-center justify-between gap-3">
            <h3 class="text-sm font-black text-slate-800">Header Dokumen</h3>
            <span v-if="detail.finalizedAt" class="text-[11px] font-semibold text-slate-400">Final {{ formatDateTime(detail.finalizedAt) }} oleh {{ detail.finalizedBy ?? "-" }}</span>
          </div>
          <packing-header-form v-model="form" :disabled="isCancelled" />
          <div v-if="!isCancelled" class="flex justify-end">
            <ui-button variant="blue" tone="solid" :class="!headerDirty || savingHeader ? 'opacity-60 pointer-events-none' : ''" :disabled="!headerDirty || savingHeader" @click="saveHeader">
              {{ savingHeader ? "Menyimpan..." : "Simpan Header" }}
            </ui-button>
          </div>
        </div>
  
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6">
          <!-- Tambah bal (hanya draft) -->
          <section v-if="isDraft" class="lg:col-span-5 min-w-0 bg-white backdrop-blur-xl rounded-2xl border border-white/60 shadow-sm p-4 md:p-5 space-y-4">
            <div>
              <h3 class="text-sm font-black text-slate-800">Tambah Bal</h3>
              <p class="mt-1 text-[11px] text-slate-400 font-semibold">Ketik atau pindai satu Lot No.; seluruh bal yang berisi roll itu ikut masuk.</p>
            </div>
  
            <div class="flex items-center gap-2">
              <div class="flex-1">
                <ui-input v-model="lotInput" type="text" :icon="ScanBarcode" placeholder="Lot No. (mis. 216112-22010-102)" @keyup.enter="addByLot" />
              </div>
              <ui-button variant="blue" :icon="Plus" :class="!lotInput.trim() || adding ? 'opacity-60 pointer-events-none' : ''" :disabled="!lotInput.trim() || adding" @click="addByLot">Tambah</ui-button>
            </div>
  
            <div class="border-t border-slate-100 pt-4 space-y-3">
              <p class="text-xs font-black text-slate-700">Atau pilih dari bal di gudang</p>
              <ui-input v-model="search" type="text" :icon="Search" placeholder="Cari Lot No. atau kode bal..." />
  
              <loading-panel-table v-if="availLoading && available.length === 0" message="Memuat bal..." />
              <p v-else-if="available.length === 0" class="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-center text-xs font-semibold text-slate-400">
                {{ appliedSearch ? "Tidak ada bal bebas yang cocok." : "Tidak ada bal bebas di gudang untuk produk ini." }}
              </p>
              <div v-else class="space-y-2 max-h-[28rem] overflow-y-auto pr-1">
                <label v-for="b in available" :key="b.id" class="flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2.5 transition-colors" :class="picked.has(b.id) ? 'border-brand-navy bg-brand-navy/5' : 'border-slate-200 bg-white hover:border-slate-300'">
                  <input type="checkbox" class="mt-0.5 h-4 w-4 rounded border-slate-300 accent-brand-navy" :checked="picked.has(b.id)" @change="togglePick(b.id)" />
                  <div class="min-w-0 text-xs">
                    <p class="font-bold text-slate-800">
                      <span class="font-mono">{{ b.code ?? `#${b.id}` }}</span>
                      <span class="ml-2 font-semibold text-slate-500">{{ b.rollCount }} roll</span>
                      <span v-if="b.outOfRange" class="ml-2 text-[10px] font-black uppercase text-amber-600">jumlah dikonfirmasi</span>
                    </p>
                    <p class="mt-0.5 truncate font-mono text-[11px] font-semibold text-slate-400">{{ winderSummary(b.lotNos) }}</p>
                  </div>
                </label>
              </div>
  
              <ui-button variant="blue" :icon="Plus" :class="picked.size === 0 || adding ? 'opacity-60 pointer-events-none' : ''" :disabled="picked.size === 0 || adding" @click="addPicked">
                {{ picked.size === 0 ? "Centang bal untuk ditambahkan" : `Tambahkan ${picked.size} bal terpilih` }}
              </ui-button>
            </div>
          </section>
  
          <!-- Isi packing list -->
          <section :class="isDraft ? 'lg:col-span-7' : 'lg:col-span-12'" class="min-w-0 space-y-4 md:space-y-6">
            <div class="bg-white backdrop-blur-xl rounded-2xl border border-white/60 shadow-sm p-4 md:p-5 space-y-4">
              <div class="flex items-center justify-between gap-3">
                <h3 class="text-sm font-black text-slate-800">Isi Packing List</h3>
                <span class="text-xs font-bold text-slate-500">{{ detail.baleCount }} bal &bull; {{ detail.rollCount }} roll</span>
              </div>
  
              <p v-if="detail.bales.length === 0" class="rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center text-xs font-semibold text-slate-400">
                {{ isCancelled ? "Packing list ini sudah dibatalkan; bal dilepas." : "Belum ada bal. Tambahkan lewat Lot No. atau pilih dari daftar bal di gudang." }}
              </p>
  
              <div class="grid grid-cols-1 gap-3" :class="!isDraft ? 'md:grid-cols-2' : ''">
                <div v-for="b in detail.bales" :key="b.id" class="rounded-2xl border border-slate-200 bg-white p-3 md:p-4">
                  <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span class="text-xs font-black text-slate-800">Bal {{ b.docNo }}</span>
                    <span class="font-mono text-[11px] font-bold text-slate-400">{{ b.code ?? `#${b.id}` }}</span>
                    <span class="text-[11px] font-semibold text-slate-500">{{ b.rollCount }} roll</span>
                    <ui-button v-if="isDraft" variant="rose" tone="solid" :icon="Trash2" icon-only class="ml-auto" :aria-label="`Keluarkan Bal ${b.docNo}`" @click="removeBale(b.id)">
                    </ui-button>
                  </div>
                  <div class="mt-3 space-y-2">
                    <div v-for="g in groupByWinder(b.rolls.map((r) => r.lotNo))" :key="g.key" class="flex flex-wrap items-center gap-1.5">
                      <span class="mr-1 font-mono text-[11px] font-bold text-slate-500">{{ g.key }}</span>
                      <span v-for="r in g.rolls" :key="r.lotNo" class="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-700" :title="rollTitle(b, r.lotNo)">{{ r.suffix }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
  
            <!-- Aksi -->
            <div v-if="!isCancelled" class="bg-white backdrop-blur-xl rounded-2xl border border-white/60 shadow-sm p-4 md:p-5 space-y-3">
              <p v-if="isDraft && missingHeader.length > 0" class="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-semibold text-amber-800">
                Belum diisi: {{ missingHeader.join(", ") }}. Tetap bisa difinalisasi, dan header masih bisa diubah setelah final.
              </p>
  
              <div v-if="confirmFinalize" class="rounded-xl border border-brand-navy/30 bg-brand-navy/5 px-3 py-3 space-y-3">
                <p class="text-xs font-semibold text-slate-700">Finalisasi akan menandai <strong>{{ detail.rollCount }} roll</strong> dalam <strong>{{ detail.baleCount }} bal</strong> sebagai <strong>Dikirim</strong> dan mengunci isi bal. Lanjutkan?</p>
                <div class="flex items-center justify-end gap-2">
                  <ui-button variant="slate" tone="solid" :disabled="finalizing" @click="confirmFinalize = false">Kembali</ui-button>
                  <ui-button variant="brand-navy" :icon="PackageCheck" :disabled="finalizing" @click="finalize">{{ finalizing ? "Memproses..." : "Ya, Finalisasi" }}</ui-button>
                </div>
              </div>
  
              <div v-else class="flex flex-wrap items-center justify-between gap-3">
                <ui-button variant="rose" tone="solid" :icon="Ban" @click="isCancelOpen = true">Batalkan Packing List</ui-button>
                <ui-button v-if="isDraft" variant="brand-navy" :icon="PackageCheck" :class="detail.baleCount === 0 ? 'opacity-60 pointer-events-none' : ''" :disabled="detail.baleCount === 0" @click="confirmFinalize = true">Finalisasi</ui-button>
              </div>
            </div>
          </section>
        </div>
      </template>
  
      <packing-cancel-modal v-model="isCancelOpen" :list-no="detail?.listNo ?? ''" :is-final="isFinal" :loading="cancelling" @confirm="onCancelConfirm" />
  
      <packing-list-print-sheet v-if="printing && detail" :list="detail" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { toast } from "vue-sonner";
import { ArrowLeft, Ban, InfoIcon, PackageCheck, Plus, Printer, ScanBarcode, Search, Trash2 } from "@lucide/vue";
import { useApi } from "~/composable/useApi";
import { errorMessage } from "~/composable/useErrorMessage";
import { emptyHeaderForm, headerFromDetail, headerPayload, validateHeader } from "~/composable/usePackingForm";
import { groupByWinder } from "~/composable/useWinderGroups";
import type { AvailableBale, PackingBale, PackingHeaderForm, PackingListDetail } from "~/types/packingTypes";

useHead({ title: "Packing List" });

const api = useApi();
const route = useRoute();
const listId = computed(() => Number(route.params.id));

const STATUS_VARIANT = { DRAFT: "amber", FINAL: "emerald", CANCELLED: "rose" } as const;
const STATUS_TEXT = { DRAFT: "Draft", FINAL: "Final", CANCELLED: "Dibatalkan" } as const;

/* ---------- Data & header ---------- */
const detail = ref<PackingListDetail | null>(null);
const loading = ref(false);
const form = ref<PackingHeaderForm>(emptyHeaderForm());
const savingHeader = ref(false);

const isDraft = computed(() => detail.value?.status === "DRAFT");
const isFinal = computed(() => detail.value?.status === "FINAL");
const isCancelled = computed(() => detail.value?.status === "CANCELLED");

/** Simpan detail dari server; isian form hanya disegarkan bila diminta (agar ketikan yang belum disimpan tidak hilang saat bal berubah). */
const setDetail = (d: PackingListDetail, resetForm: boolean) => {
  detail.value = d;
  if (resetForm) form.value = headerFromDetail(d);
};

const headerDirty = computed(() => !!detail.value && JSON.stringify(headerPayload(form.value)) !== JSON.stringify(headerPayload(headerFromDetail(detail.value))));

const missingHeader = computed(() => {
  const missing: string[] = [];
  if (!form.value.invoiceNo.trim()) missing.push("Invoice");
  if (!form.value.containerNo.trim()) missing.push("Container");
  if (!form.value.deliveryDate) missing.push("Tanggal kirim");
  return missing;
});

const fetchDetail = async () => {
  loading.value = true;
  try {
    setDetail(await api<PackingListDetail>(`/packing/lists/${listId.value}`), true);
  } catch (err: any) {
    console.error("Gagal memuat packing list:", err);
    toast?.error("Gagal Memuat Packing List", { description: errorMessage(err, "Packing list tidak ditemukan atau terjadi kesalahan server.") });
    await navigateTo("/packing-list");
  } finally {
    loading.value = false;
  }
};

const saveHeader = async () => {
  if (!detail.value || !headerDirty.value) return;
  const invalid = validateHeader(form.value);
  if (invalid) {
    toast?.error("Isian Belum Valid", { description: invalid });
    return;
  }
  savingHeader.value = true;
  try {
    setDetail(await api<PackingListDetail>(`/packing/lists/${listId.value}`, { method: "PATCH", body: headerPayload(form.value) }), true);
    toast?.success("Header Tersimpan", { description: "Perubahan header packing list disimpan." });
  } catch (err: any) {
    console.error("Gagal menyimpan header:", err);
    toast?.error("Gagal Menyimpan Header", { description: errorMessage(err, "Terjadi kesalahan saat menyimpan header.") });
  } finally {
    savingHeader.value = false;
  }
};

/* ---------- Tambah bal ---------- */
const lotInput = ref("");
const adding = ref(false);

const available = ref<AvailableBale[]>([]);
const availLoading = ref(false);
const search = ref("");
const appliedSearch = ref(""); // search yang sudah di-debounce
const picked = ref(new Set<number>());

let availSeq = 0;
const fetchAvailable = async () => {
  if (!detail.value || !isDraft.value) return;
  const seq = ++availSeq;
  availLoading.value = true;
  try {
    const res = await api<AvailableBale[]>("/packing/available-bales", {
      query: { materialItemId: detail.value.materialItemId, search: appliedSearch.value || undefined },
    });
    if (seq !== availSeq) return;
    available.value = res;
    // Buang centang untuk bal yang sudah tidak tersedia
    const ids = new Set(res.map((b) => b.id));
    picked.value.forEach((id) => {
      if (!ids.has(id)) picked.value.delete(id);
    });
  } catch (err: any) {
    console.error("Gagal memuat bal:", err);
    toast?.error("Gagal Memuat Bal", { description: errorMessage(err, "Terjadi kesalahan saat mengambil daftar bal.") });
  } finally {
    if (seq === availSeq) availLoading.value = false;
  }
};

// Debounce pencarian
let searchTimer: ReturnType<typeof setTimeout> | undefined;
watch(search, (v) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => (appliedSearch.value = v.trim()), 300);
});
watch(appliedSearch, fetchAvailable);
onBeforeUnmount(() => clearTimeout(searchTimer));

const togglePick = (id: number) => {
  if (picked.value.has(id)) picked.value.delete(id);
  else picked.value.add(id);
};

/** Ringkasan isi bal untuk daftar pilihan: winder pertama + jumlah roll, dan sisa winder. */
const winderSummary = (lotNos: string[]) => {
  const groups = groupByWinder(lotNos);
  const first = groups[0];
  if (!first) return "";
  const rest = groups.length - 1;
  return `${first.key} (${first.rolls.length})${rest > 0 ? ` +${rest} winder lain` : ""}`;
};

const callAdd = async (body: { lotNo?: string; baleIds?: number[] }) => {
  if (!detail.value) return false;
  adding.value = true;
  try {
    const res = await api<{ added: { id: number; code: string | null; rollCount: number }[]; detail: PackingListDetail }>(`/packing/lists/${listId.value}/bales`, { method: "POST", body });
    setDetail(res.detail, false);
    if (res.added.length > 0) {
      toast?.success("Bal Ditambahkan", { description: res.added.map((b) => `${b.code ?? `#${b.id}`} (${b.rollCount} roll)`).join(", ") });
    } else {
      toast?.info("Sudah Ada", { description: "Bal itu sudah ada di packing list ini." });
    }
    await fetchAvailable();
    return true;
  } catch (err: any) {
    console.error("Gagal menambah bal:", err);
    toast?.error("Gagal Menambah Bal", { description: errorMessage(err, "Terjadi kesalahan saat menambah bal.") });
    return false;
  } finally {
    adding.value = false;
  }
};

const addByLot = async () => {
  const raw = lotInput.value.trim();
  if (!raw || adding.value || !detail.value) return;

  // Hasil pindai berformat "<Material Code> <Lot No.>": ambil token terakhir sebagai Lot No.
  const tokens = raw.split(/\s+/);
  const lotNo = tokens[tokens.length - 1] ?? raw;
  if (tokens.length === 2 && tokens[0] !== detail.value.materialCode) {
    toast?.error("Material Tidak Sesuai", { description: `Hasil scan untuk material ${tokens[0]}, sedangkan packing list ini untuk ${detail.value.materialCode}.` });
    return;
  }

  if (await callAdd({ lotNo })) lotInput.value = "";
};

const addPicked = async () => {
  if (picked.value.size === 0 || adding.value) return;
  if (await callAdd({ baleIds: [...picked.value] })) picked.value.clear();
};

const removeBale = async (baleId: number) => {
  try {
    setDetail(await api<PackingListDetail>(`/packing/lists/${listId.value}/bales/${baleId}`, { method: "DELETE" }), false);
    await fetchAvailable();
  } catch (err: any) {
    console.error("Gagal mengeluarkan bal:", err);
    toast?.error("Gagal Mengeluarkan Bal", { description: errorMessage(err, "Terjadi kesalahan saat mengeluarkan bal.") });
  }
};

/** Tooltip roll: Hole dan Joint (= Addition) bila terisi. */
const rollTitle = (b: PackingBale, lotNo: string) => {
  const r = b.rolls.find((x) => x.lotNo === lotNo);
  if (!r) return lotNo;
  const extra = [r.hole !== null ? `Hole ${r.hole}` : "", r.addition !== null ? `Joint ${r.addition}` : ""].filter(Boolean).join(", ");
  return extra ? `${lotNo} (${extra})` : lotNo;
};

/* ---------- Finalisasi & batal ---------- */
const confirmFinalize = ref(false);
const finalizing = ref(false);

const finalize = async () => {
  finalizing.value = true;
  try {
    setDetail(await api<PackingListDetail>(`/packing/lists/${listId.value}/finalize`, { method: "POST" }), true);
    confirmFinalize.value = false;
    toast?.success("Packing List Final", { description: "Bal dan roll berstatus Dikirim. Packing list siap dicetak." });
  } catch (err: any) {
    console.error("Gagal finalisasi:", err);
    toast?.error("Gagal Finalisasi", { description: errorMessage(err, "Terjadi kesalahan saat finalisasi.") });
    await fetchDetail();
  } finally {
    finalizing.value = false;
  }
};

const isCancelOpen = ref(false);
const cancelling = ref(false);

const onCancelConfirm = async (reason: string) => {
  cancelling.value = true;
  try {
    setDetail(await api<PackingListDetail>(`/packing/lists/${listId.value}/cancel`, { method: "POST", body: { reason } }), true);
    isCancelOpen.value = false;
    toast?.success("Packing List Dibatalkan", { description: "Bal kembali bebas di gudang." });
  } catch (err: any) {
    console.error("Gagal membatalkan:", err);
    toast?.error("Gagal Membatalkan", { description: errorMessage(err, "Terjadi kesalahan saat membatalkan packing list.") });
  } finally {
    cancelling.value = false;
  }
};

/* ---------- Cetak ---------- */
const printing = ref(false);

const printList = async () => {
  printing.value = true;
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 100));
  window.addEventListener("afterprint", () => (printing.value = false), { once: true });
  window.print();
};

onMounted(async () => {
  await fetchDetail();
  await fetchAvailable();
});

const formatDateTime = (iso: string) => new Date(iso).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" });
</script>
