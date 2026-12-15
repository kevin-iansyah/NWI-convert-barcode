<template>
  <div class="max-w-7xl mx-auto space-y-6 md:space-y-8 px-2 md:px-0">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative z-20">
      <page-header title="Terima Barang" subtitle="Catat roll yang masuk gudang dan kelompokkan per bal" />
      <ui-button variant="slate" tone="solid" :icon="ArrowLeft" @click="navigateTo('/gudang')">Daftar Penerimaan</ui-button>
    </div>

    <div class="space-y-4 md:space-y-6">
      <!-- Pilih material -->
      <div class="bg-white backdrop-blur-xl rounded-2xl border border-white/60 shadow-sm p-4 md:p-6">
        <loading-panel-table v-if="materialsLoading" message="Memuat daftar material..." />
        <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <div>
            <ui-label>Material</ui-label>
            <ui-select v-model="materialKey" :options="materialOptions" />
          </div>
          <p v-if="material" class="text-[11px] font-semibold text-slate-500">{{ baleSettingText }}</p>
          <p v-else class="text-[11px] font-semibold text-slate-400">Pilih material yang diterima. Satu penerimaan hanya untuk satu material; ganti material akan mengosongkan daftar bal.</p>
        </div>
      </div>
  
      <div v-if="material" class="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6">
        <!-- 1. Cari dan centang -->
        <section class="lg:col-span-5 min-w-0 bg-white backdrop-blur-xl rounded-2xl border border-white/60 shadow-sm p-4 md:p-5 space-y-4">
          <div>
            <h3 class="text-sm font-black text-slate-800">1. Cari dan centang roll</h3>
            <p class="mt-1 text-[11px] text-slate-400 font-semibold">Cari satu Lot No.; semua roll dari winder yang sama yang belum masuk gudang akan muncul, tinggal dicentang.</p>
          </div>
  
          <ui-input v-model="search" type="text" :icon="Search" placeholder="Lot No. (mis. 22010 atau 216112-22010-102)" />
  
          <loading-panel-table v-if="availLoading && winders.length === 0" message="Memuat roll..." />
  
          <div v-else-if="winders.length === 0" class="rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center text-xs font-semibold text-slate-400">
            {{ appliedSearch ? "Tidak ada roll belum masuk gudang yang cocok dengan pencarian ini." : "Tidak ada roll yang menunggu masuk gudang untuk material ini." }}
          </div>
  
          <div v-else class="space-y-3">
            <p v-if="!appliedSearch" class="text-[11px] font-semibold text-slate-400">Winder terbaru yang masih punya roll belum masuk gudang:</p>
  
            <div v-for="w in winders" :key="w.winderKey" class="rounded-2xl border border-slate-100 bg-white">
              <div class="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-t-2xl border-b border-slate-100 bg-slate-50/70 px-3 py-2.5">
                <input type="checkbox" class="h-4 w-4 rounded border-slate-300 accent-brand-navy" aria-label="Pilih semua roll winder ini" :checked="winderAllSelected(w)" :disabled="remaining(w).length === 0" @change="toggleWinder(w)" />
                <span class="font-mono text-xs font-bold text-slate-800">{{ w.winderKey }}</span>
                <span class="text-[11px] font-semibold text-slate-500">{{ remaining(w).length }} roll belum masuk</span>
                <span v-if="w.inStockCount" class="text-[11px] font-semibold text-emerald-600">{{ w.inStockCount }} sudah di gudang</span>
                <span v-if="w.shippedCount" class="text-[11px] font-semibold text-slate-400">{{ w.shippedCount }} dikirim</span>
                <span class="ml-auto whitespace-nowrap text-[11px] font-semibold text-slate-400">dicetak {{ formatDateTime(w.printedAt) }}</span>
              </div>
  
              <p v-if="remaining(w).length === 0" class="px-3 py-3 text-[11px] font-semibold text-slate-400">Semua roll winder ini sudah ada di daftar bal.</p>
              <div v-else class="grid grid-cols-3 sm:grid-cols-4 gap-2 p-3">
                <label
                  v-for="r in remaining(w)"
                  :key="r.id"
                  class="flex cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-1.5 font-mono text-xs font-bold transition-colors"
                  :class="[selected.has(r.lotNo) ? 'border-brand-navy bg-brand-navy/5 text-slate-900' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300', r.lotNo === highlightLot ? 'ring-2 ring-amber-400' : '']"
                  :title="r.lotNo"
                >
                  <input type="checkbox" class="h-3.5 w-3.5 rounded border-slate-300 accent-brand-navy" :checked="selected.has(r.lotNo)" @change="toggleRoll(r)" />
                  {{ suffixOf(r.lotNo) }}
                </label>
              </div>
            </div>
  
            <p v-if="truncated" class="text-[11px] font-semibold text-amber-600">Hasil dipotong karena terlalu banyak winder. Persempit pencarian dengan Lot No. yang lebih lengkap.</p>
          </div>
  
          <!-- Tambahkan ke bal aktif -->
          <div class="sticky bottom-3 z-10">
            <ui-button variant="blue" :icon="Plus" :class="selectedCount === 0 ? 'opacity-60 pointer-events-none' : ''" :disabled="selectedCount === 0" @click="addSelected">
              {{ selectedCount === 0 ? "Centang roll untuk ditambahkan" : `Tambahkan ${selectedCount} roll ke Bal ${activeIndex + 1}` }}
            </ui-button>
          </div>
        </section>
  
        <!-- 2. Bal -->
        <section class="lg:col-span-7 min-w-0 space-y-4 md:space-y-6">
          <div class="bg-white backdrop-blur-xl rounded-2xl border border-white/60 shadow-sm p-4 md:p-5 space-y-4">
            <div class="flex items-start justify-between gap-3">
              <div>
                <h3 class="text-sm font-black text-slate-800">2. Bal</h3>
                <p class="mt-1 text-[11px] text-slate-400 font-semibold">Klik sebuah bal untuk menjadikannya tujuan penambahan. Satu bal boleh berisi roll dari beberapa winder.</p>
              </div>
              <ui-button variant="blue" tone="solid" :icon="Plus" @click="addBale">Bal Baru</ui-button>
            </div>
  
            <div class="space-y-3">
              <div
                v-for="(b, i) in bales"
                :key="b.key"
                class="cursor-pointer rounded-2xl border bg-white p-3 md:p-4 transition-colors"
                :class="activeIndex === i ? 'border-brand-navy ring-2 ring-brand-navy/20' : 'border-slate-200 hover:border-slate-300'"
                @click="activeIndex = i"
              >
                <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span class="text-xs font-black text-slate-800">Bal {{ i + 1 }}</span>
                  <ui-badge :variant="stateVariant(baleState(b))" tone="solid">{{ stateText(b) }}</ui-badge>
                  <span v-if="activeIndex === i" class="text-[11px] font-bold text-brand-navy">tujuan penambahan</span>
                  <ui-button variant="rose" tone="solid" :icon="Trash2" icon-only :aria-label="`Hapus Bal ${i + 1}`" class="ml-auto" @click.stop="removeBale(i)"></ui-button>
                </div>
  
                <p v-if="b.lotNos.length === 0" class="mt-2 text-[11px] font-semibold text-slate-400">Belum ada roll. Centang roll di sebelah kiri lalu tambahkan ke bal ini.</p>
                <div v-else class="mt-3 space-y-2">
                  <div v-for="g in groupByWinder(b.lotNos)" :key="g.key" class="flex flex-wrap items-center gap-1.5">
                    <span class="mr-1 font-mono text-[11px] font-bold text-slate-500">{{ g.key }}</span>
                    <span v-for="r in g.rolls" :key="r.lotNo" class="inline-flex items-center gap-1 rounded-md bg-slate-200 px-2.5 py-1.5 font-mono text-[11px] font-bold text-slate-700">
                      {{ r.suffix }}
                      <button type="button" class="text-slate-400 hover:text-rose-600" :aria-label="`Keluarkan ${r.lotNo}`" @click.stop="removeRoll(i, r.lotNo)">
                        <X class="h-3 w-3" />
                      </button>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
  
          <!-- Simpan -->
          <div class="bg-white backdrop-blur-xl rounded-2xl border border-white/60 shadow-sm p-4 md:p-5 space-y-3">
            <ui-input v-model="note" type="text" maxlength="255" placeholder="Catatan penerimaan (opsional)" />
  
            <label v-if="outOfRangeCount > 0" class="flex cursor-pointer items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-semibold text-amber-800">
              <input v-model="confirmOut" type="checkbox" class="mt-0.5 h-4 w-4 rounded border-amber-300 accent-brand-navy" />
              <span>Saya konfirmasi {{ outOfRangeCount }} bal berwarna kuning (jumlah di luar setting) sudah sesuai kondisi fisik.</span>
            </label>
  
            <div class="flex flex-wrap items-center justify-between gap-3">
              <p class="text-xs font-semibold text-slate-500">{{ filledBales.length }} bal &bull; {{ totalRolls }} roll</p>
              <ui-button variant="blue" :icon="PackageCheck" :class="!canSave ? 'opacity-60 pointer-events-none' : ''" :disabled="!canSave" @click="save">
                {{ saving ? "Menyimpan..." : "Simpan Penerimaan" }}
              </ui-button>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { toast } from "vue-sonner";
import { ArrowLeft, PackageCheck, Plus, Search, Trash2, X } from "@lucide/vue";
import { useApi } from "~/composable/useApi";
import { errorMessage } from "~/composable/useErrorMessage";
import { groupByWinder, suffixOf } from "~/composable/useWinderGroups";
import type { MaterialItemRow } from "~/types/labelTypes";
import type { AvailableResponse, AvailableRoll, AvailableWinder } from "~/types/warehouseTypes";

useHead({ title: "Terima Barang" });

const api = useApi();

/* ---------- Material ---------- */
const materials = ref<MaterialItemRow[]>([]);
const materialsLoading = ref(false);
const materialKey = ref("");

const material = computed(() => materials.value.find((m) => String(m.id) === materialKey.value) ?? null);
const materialOptions = computed(() => [{ label: "Pilih material...", value: "" }, ...materials.value.map((m) => ({ label: `${m.materialCode} - ${m.productName}`, value: String(m.id) }))]);

/* ---------- Setting roll per bal ---------- */
const target = computed(() => material.value?.rollsPerBale ?? null);
const tolerance = computed(() => material.value?.rollsPerBaleTolerance ?? 0);
const minRolls = computed(() => (target.value === null ? null : Math.max(1, target.value - tolerance.value)));
const maxRolls = computed(() => (target.value === null ? null : target.value + tolerance.value));

const baleSettingText = computed(() => {
  if (target.value === null) return "Roll per bal belum disetting untuk material ini: tambahkan bal baru secara manual lewat tombol Bal Baru.";
  const range = tolerance.value > 0 ? ` (rentang ${minRolls.value} - ${maxRolls.value})` : "";
  return `Setting: ${target.value} roll per bal${range}. Bal baru terbuka otomatis setiap ${target.value} roll.`;
});

/* ---------- Roll yang tersedia (dari server) ---------- */
const winders = ref<AvailableWinder[]>([]);
const truncated = ref(false);
const availLoading = ref(false);
const search = ref("");
const appliedSearch = ref(""); // search yang sudah di-debounce
const selected = ref(new Set<string>()); // Lot No. yang dicentang, belum masuk bal

/** Lot No. utuh yang diketik (mis. dari pemindaian) disorot pada hasil. */
const highlightLot = computed(() => (/^\S+-\d{3}$/.test(appliedSearch.value) ? appliedSearch.value : ""));

let availSeq = 0;
const fetchAvailable = async () => {
  if (!material.value) {
    winders.value = [];
    return;
  }
  const seq = ++availSeq;
  availLoading.value = true;
  try {
    const res = await api<AvailableResponse>("/warehouse/available", {
      query: { materialItemId: material.value.id, search: appliedSearch.value || undefined },
    });
    if (seq !== availSeq) return;
    winders.value = res.winders;
    truncated.value = res.truncated;
    selected.value.clear(); // pilihan lama tidak relevan lagi dengan hasil baru
  } catch (err: any) {
    console.error("Gagal memuat roll:", err);
    toast?.error("Gagal Memuat Roll", { description: errorMessage(err, "Terjadi kesalahan saat mengambil daftar roll.") });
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

/* ---------- Bal (draf, belum disimpan) ---------- */
interface DraftBale {
  key: number;
  lotNos: string[];
}
let baleSeq = 0;
const newBale = (): DraftBale => ({ key: ++baleSeq, lotNos: [] });

const bales = ref<DraftBale[]>([newBale()]);
const activeIndex = ref(0);
const note = ref("");
const confirmOut = ref(false);
const saving = ref(false);

/** Roll yang sudah dimasukkan ke salah satu bal (tidak muncul lagi untuk dicentang). */
const usedLots = computed(() => new Set(bales.value.flatMap((b) => b.lotNos)));
const remaining = (w: AvailableWinder) => w.rolls.filter((r) => !usedLots.value.has(r.lotNo));

const toggleRoll = (r: AvailableRoll) => {
  if (selected.value.has(r.lotNo)) selected.value.delete(r.lotNo);
  else selected.value.add(r.lotNo);
};
const winderAllSelected = (w: AvailableWinder) => {
  const rem = remaining(w);
  return rem.length > 0 && rem.every((r) => selected.value.has(r.lotNo));
};
const toggleWinder = (w: AvailableWinder) => {
  const rem = remaining(w);
  if (winderAllSelected(w)) rem.forEach((r) => selected.value.delete(r.lotNo));
  else rem.forEach((r) => selected.value.add(r.lotNo));
};

/** Roll yang dicentang, urut sesuai tampilan (winder lalu Lot No.). */
const orderedSelection = computed(() =>
  winders.value
    .flatMap((w) => remaining(w))
    .filter((r) => selected.value.has(r.lotNo))
    .map((r) => r.lotNo),
);
const selectedCount = computed(() => orderedSelection.value.length);

/**
 * Tambahkan roll terpilih ke bal aktif. Bila setting roll per bal ada, bal yang penuh otomatis disusul bal baru
 * (sisa roll mengalir ke bal berikutnya); tanpa setting semua masuk ke bal aktif.
 */
const addSelected = () => {
  const lots = orderedSelection.value;
  if (lots.length === 0) return;

  const cap = target.value;
  let idx = Math.min(activeIndex.value, bales.value.length - 1);
  for (const lotNo of lots) {
    let bale = bales.value[idx]!;
    if (cap !== null && bale.lotNos.length >= cap) {
      bales.value.push(newBale());
      idx = bales.value.length - 1;
      bale = bales.value[idx]!;
    }
    bale.lotNos.push(lotNo);
  }

  // Bal yang baru saja penuh: siapkan bal kosong berikutnya agar roll selanjutnya tidak tercampur
  if (cap !== null && bales.value[idx]!.lotNos.length >= cap) {
    bales.value.push(newBale());
    idx = bales.value.length - 1;
  }
  activeIndex.value = idx;
  selected.value.clear();
};

const addBale = () => {
  bales.value.push(newBale());
  activeIndex.value = bales.value.length - 1;
};

const removeRoll = (baleIndex: number, lotNo: string) => {
  const bale = bales.value[baleIndex];
  if (bale) bale.lotNos = bale.lotNos.filter((l) => l !== lotNo);
};

const removeBale = (i: number) => {
  if (bales.value.length === 1) {
    bales.value = [newBale()];
    activeIndex.value = 0;
    return;
  }
  bales.value.splice(i, 1);
  activeIndex.value = Math.min(activeIndex.value, bales.value.length - 1);
};

/* ---------- Status bal & ringkasan ---------- */
type BaleState = "empty" | "ok" | "out" | "free";
const baleState = (b: DraftBale): BaleState => {
  const n = b.lotNos.length;
  if (n === 0) return "empty";
  if (minRolls.value === null || maxRolls.value === null) return "free";
  return n >= minRolls.value && n <= maxRolls.value ? "ok" : "out";
};
/** Variant ui-badge per status bal (as const agar tipenya literal, bukan string biasa). */
const STATE_VARIANT = { empty: "slate", free: "slate", ok: "emerald", out: "amber" } as const;
const stateVariant = (s: BaleState) => STATE_VARIANT[s];
const stateText = (b: DraftBale) => {
  const n = b.lotNos.length;
  const s = baleState(b);
  if (s === "empty") return "Kosong";
  if (target.value === null) return `${n} roll`;
  return s === "out" ? `${n} roll, di luar ${minRolls.value}-${maxRolls.value}` : `${n} / ${target.value} roll`;
};

const filledBales = computed(() => bales.value.filter((b) => b.lotNos.length > 0));
const totalRolls = computed(() => filledBales.value.reduce((sum, b) => sum + b.lotNos.length, 0));
const outOfRangeCount = computed(() => filledBales.value.filter((b) => baleState(b) === "out").length);
const canSave = computed(() => !saving.value && filledBales.value.length > 0 && (outOfRangeCount.value === 0 || confirmOut.value));

/* ---------- Simpan ---------- */
const save = async () => {
  if (!material.value || !canSave.value) return;
  saving.value = true;
  try {
    const res = await api<{ id: number; receiptNo: string | null }>("/warehouse/receipts", {
      method: "POST",
      body: {
        materialItemId: material.value.id,
        note: note.value.trim() || undefined,
        bales: filledBales.value.map((b) => ({ lotNos: b.lotNos, confirmed: baleState(b) === "out" ? true : undefined })),
      },
    });
    toast?.success("Penerimaan Tersimpan", { description: `${res.receiptNo ?? "Penerimaan"}: ${filledBales.value.length} bal, ${totalRolls.value} roll.` });
    await navigateTo(`/gudang/${res.id}`);
  } catch (err: any) {
    console.error("Gagal menyimpan penerimaan:", err);
    toast?.error("Gagal Menyimpan Penerimaan", { description: errorMessage(err, "Terjadi kesalahan saat menyimpan penerimaan.") });
    await fetchAvailable(); // roll mungkin berubah (mis. sudah diterima dari PC lain)
  } finally {
    saving.value = false;
  }
};

/* ---------- Ganti material ---------- */
watch(materialKey, () => {
  bales.value = [newBale()];
  activeIndex.value = 0;
  selected.value.clear();
  note.value = "";
  confirmOut.value = false;
  search.value = "";
  appliedSearch.value = "";
  winders.value = [];
  fetchAvailable();
});

onMounted(async () => {
  materialsLoading.value = true;
  try {
    materials.value = await api<MaterialItemRow[]>("/material-item", { query: { isActive: "true" } });
  } catch (err: any) {
    console.error("Gagal memuat material item:", err);
    toast?.error("Gagal Memuat Data", { description: errorMessage(err, "Terjadi kesalahan saat mengambil daftar material item.") });
  } finally {
    materialsLoading.value = false;
  }
});

const formatDateTime = (iso: string) => new Date(iso).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" });
</script>