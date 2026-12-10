<template>
  <Teleport to="body">
    <Transition enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0" leave-active-class="transition duration-150 ease-in" leave-to-class="opacity-0">
      <div v-if="modelValue" class="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm" @click.self="close">
        <div class="bg-white rounded-3xl p-4 md:p-6 max-w-5xl w-full shadow-2xl border border-slate-100 space-y-4 max-h-[92vh] overflow-y-auto">
          <!-- Header -->
          <div class="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-blue to-blue-600 flex items-center justify-center text-white shrink-0">
                <Printer class="w-4 h-4" />
              </div>
              <div class="min-w-0">
                <h3 class="text-sm font-black text-slate-800 truncate">Buat Stiker &bull; {{ item.materialCode }}</h3>
                <p class="text-[11px] text-slate-400 font-semibold truncate">{{ item.productName }} &bull; {{ item.spec }}</p>
              </div>
            </div>
            <button type="button" class="shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors" @click="close">
              <X class="w-4 h-4" />
            </button>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <!-- ===== Kiri: isian ===== -->
            <div class="space-y-4 min-w-0">
              <!-- No. Lot: mesin, lot, winder, slitter (tahun, bulan, tanggal, dan width otomatis) -->
              <div class="space-y-3">
                <!-- <p class="text-[11px] font-black uppercase tracking-wider text-slate-500">No. Lot</p> -->

                <ui-alert v-if="!lotSettingReady" variant="amber" :icon="Info">
                  <template #description>Setting No. Lot material ini belum lengkap (mesin aktif dengan kode lot dan jumlah roll kecil per winder roll). Lengkapi di Master Material Item atau Master Mesin.</template>
                </ui-alert>

                <div class="grid grid-cols-2 gap-3">
                  <form-group label="Mesin">
                    <div v-if="machineOptions.length === 1" class="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700">{{ machineOptions[0]?.label }}</div>
                    <ui-select v-else v-model="machineKey" :options="machineOptions" />
                  </form-group>
                  <form-group label="Lot (batch produksi)">
                    <ui-input v-model="lotInput" type="text" inputmode="numeric" placeholder="1 - 9" />
                  </form-group>
                  <form-group label="Winder Roll">
                    <ui-input v-model="winderInput" type="text" inputmode="numeric" placeholder="001 - 999" />
                  </form-group>
                  <form-group label="Slitter">
                    <ui-input v-model="slitterInput" type="text" inputmode="numeric" placeholder="1 - 9" />
                  </form-group>
                </div>

                <p class="text-[11px] text-slate-400 font-semibold">
                  Lot No.: <span class="font-mono font-bold text-slate-600">{{ lotKeyPreview ? `${lotKeyPreview}XX` : "-" }}</span>
                  &bull; XX = nomor width otomatis (01, 02, ...), lanjut dari cetakan sebelumnya bila Mesin, Lot, dan Winder sama (Slitter boleh berbeda).
                </p>

                <!-- Saran dari cetakan terakhir material ini -->
                <div v-if="lastSticker && lastSticker.winderNo !== null" class="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-blue-100 bg-blue-50/60 px-3 py-2 text-[11px] font-semibold text-slate-600">
                  <span>
                    Cetakan terakhir: <span class="font-mono font-bold text-slate-700">{{ lastSticker.lotNo }}</span> &bull; {{ formatWhen(lastSticker.createdAt) }}
                  </span>
                  <button v-if="nextWinderText" type="button" class="font-bold text-brand-navy hover:underline" @click="applyLast('next')">Winder berikutnya ({{ nextWinderText }})</button>
                  <button type="button" class="font-bold text-brand-navy hover:underline" @click="applyLast('same')">Winder sama ({{ pad3(lastSticker.winderNo) }})</button>
                </div>

                <!-- Petunjuk lanjutan width bila winder yang diisi sudah pernah dicetak hari ini -->
                <p v-if="winderLastWidth > 0" class="text-[11px] font-semibold" :class="winderLastWidth + count > MAX_WIDTH_NO ? 'text-rose-600' : 'text-amber-600'">
                  Winder {{ winderInput }} sudah punya {{ winderLastWidth }} stiker, cetakan ini lanjut dari width {{ String(winderLastWidth + 1).padStart(2, "0") }}.
                  <template v-if="winderLastWidth + count > MAX_WIDTH_NO">Jumlah stiker melebihi batas width {{ MAX_WIDTH_NO }}; kurangi jumlah atau periksa nomor Winder.</template>
                </p>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <form-group label="Jumlah Stiker">
                  <div class="flex items-center gap-2">
                    <ui-button type="button" variant="slate" tone="solid" :icon="Minus" icon-only :disabled="count <= minCount" @click="setCount(count - 1)"> </ui-button>
                    <ui-input v-model="countInput" type="number" :min="minCount" :max="maxCount" :disabled="minCount === maxCount" />
                    <ui-button type="button" variant="slate" tone="solid" :icon="Plus" icon-only :disabled="count >= maxCount" @click="setCount(count + 1)"> </ui-button>
                  </div>
                  <p class="mt-1.5 text-[11px] text-slate-400 font-semibold">{{ countHint }}</p>
                </form-group>

                <form-group label="PIC (satu untuk semua stiker)">
                  <ui-select-search v-model="picId" :options="picOptions" :disabled="picsLoading" placeholder="Pilih PIC" search-placeholder="Cari nama atau username PIC..." />
                </form-group>
              </div>

              <!-- Hole & Addition per stiker -->
              <div>
                <div class="flex items-center justify-between mb-1.5">
                  <ui-label>Hole &amp; Addition per stiker</ui-label>
                  <button v-if="count > 1" type="button" class="text-[11px] font-bold text-brand-navy hover:underline" @click="copyFirstRow">Samakan semua dengan baris 1</button>
                </div>
                <div class="max-h-64 overflow-y-auto rounded-xl border border-slate-200">
                  <table class="min-w-full text-xs">
                    <thead class="sticky top-0 z-[999] bg-slate-50 text-[11px] uppercase font-bold tracking-wider text-slate-500">
                      <tr>
                        <th class="px-3 py-2 text-left w-12">No</th>
                        <th class="px-3 py-2 text-left">Hole</th>
                        <th class="px-3 py-2 text-left">Addition</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                      <tr v-for="(r, i) in rows" :key="i" :class="i === previewIndex ? 'bg-brand-blue' : ''" @click="previewIndex = i">
                        <td class="px-3 py-2 font-semibold" :class="i === previewIndex ? 'text-white' : 'text-slate-400'">{{ i + 1 }}</td>
                        <td class="px-3 py-1.5">
                          <ui-input v-model="r.hole" type="number" min="0" step="1" inputmode="numeric" placeholder="-" :class="isValid(r.hole) ? 'border-slate-200' : 'border-rose-400 bg-rose-50'" />
                        </td>
                        <td class="px-3 py-1.5">
                          <ui-input v-model="r.addition" type="number" min="0" step="1" inputmode="numeric" placeholder="-" :class="isValid(r.addition) ? 'border-slate-200' : 'border-rose-400 bg-rose-50'" />
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p class="mt-1.5 text-[11px] text-slate-400 font-semibold">Boleh dikosongkan (dicetak "-"). Hanya angka bulat, minimal 0.</p>
              </div>

              <label-print-settings />
            </div>

            <!-- ===== Kanan: preview ===== -->
            <div class="space-y-3 min-w-0">
              <div class="flex items-center justify-between">
                <p class="text-[11px] font-black text-slate-400 tracking-widest uppercase">Preview stiker {{ previewIndex + 1 }} dari {{ count }}</p>
                <div class="flex items-center gap-1">
                  <ui-button variant="slate" tone="solid" :icon="ChevronLeft" icon-only :disabled="previewIndex <= 0" @click="previewIndex--"> </ui-button>
                  <ui-button variant="slate" tone="solid" :icon="ChevronRight" icon-only :disabled="previewIndex >= count - 1" @click="previewIndex++"> </ui-button>
                </div>
              </div>

              <div class="overflow-auto rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-3">
                <label-sticker :sticker="previewSticker" :kind="config.kind" :mode="config.mode" :width-mm="size.widthMm" :height-mm="size.heightMm" />
              </div>

              <p class="text-[11px] text-slate-400 font-semibold">Nomor width (XX) ditentukan sistem saat dicetak, jadi di preview masih "XX". Lot No. final ada pada stiker yang tercetak.</p>
            </div>
          </div>

          <!-- Footer -->
          <div class="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
            <ui-button variant="slate" tone="soft" :disabled="submitting" @click="close">Batal</ui-button>
            <ui-button variant="brand-navy" :icon="submitting ? SpinningLoader : Printer" :class="!canSubmit || submitting ? 'opacity-60 pointer-events-none' : ''" :disabled="!canSubmit || submitting" @click="onSubmit">
              {{ submitting ? "Mencetak..." : `Cetak ${count} Stiker` }}
            </ui-button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, h } from "vue";
import { toast } from "vue-sonner";
import { X, Printer, Minus, Plus, ChevronLeft, ChevronRight, Loader2, Info } from "@lucide/vue";
import { useApi } from "~/composable/useApi";
import { useLabelConfig } from "~/composable/useLabelConfig";
import { errorMessage } from "~/composable/useErrorMessage";
import { buildWinderKey, toDateParts } from "~/composable/useLotNumber";
import type { MaterialItemRow, Paginated, PicOption, StickerRow, StickerView } from "~/types/labelTypes";

const props = defineProps<{
  modelValue: boolean;
  item: MaterialItemRow;
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: boolean): void;
  /** Dipanggil setelah stiker berhasil dibuat di server (lengkap dengan Lot No.), siap dicetak. */
  (e: "created", stickers: StickerRow[]): void;
}>();

/** Nomor width terbesar pada Lot No. (2 digit). Rentang jumlah stiker mengikuti setting material (roll kecil per winder roll ± toleransi). */
const MAX_WIDTH_NO = 99;
const LAST_PIC_KEY = "label_last_pic";

const api = useApi();
const { config, size } = useLabelConfig();

// ui-button meneruskan class ukuran ke ikon secara otomatis, jadi cukup menambah animate-spin.
const SpinningLoader = () => h(Loader2, { class: "animate-spin" });

interface Row {
  hole: number | string;
  addition: number | string;
}

const count = ref(1);
const countInput = ref<number | string>(1);
const rows = ref<Row[]>([{ hole: "", addition: "" }]);
const picId = ref<number | null>(null);
const pics = ref<PicOption[]>([]);
const picsLoading = ref(false);
const previewIndex = ref(0);
const submitting = ref(false);

/* ---------- Setting No. Lot (dari master material) ---------- */

/** Jumlah roll kecil per winder roll ± toleransi menentukan jumlah stiker yang boleh dicetak. */
const defaultCount = computed(() => props.item.rollsPerWinder ?? 1);
const minCount = computed(() => Math.max(1, defaultCount.value - (props.item.rollsPerWinderTolerance ?? 0)));
const maxCount = computed(() => defaultCount.value + (props.item.rollsPerWinderTolerance ?? 0));
const countHint = computed(() => {
  const tol = props.item.rollsPerWinderTolerance ?? 0;
  if (props.item.rollsPerWinder == null) return "Jumlah roll kecil per winder roll belum disetting.";
  return tol > 0 ? `Setting: ${defaultCount.value} ± ${tol} roll kecil per winder roll (${minCount.value} - ${maxCount.value} stiker).` : `Setting: ${defaultCount.value} roll kecil per winder roll (jumlah tetap).`;
});

/** Hanya mesin aktif yang punya Kode Lot yang bisa dipakai; urutan pertama menjadi default. */
const machineOptions = computed(() =>
  (props.item.machines ?? [])
    .filter((m) => m.isActive && m.lotCode)
    .map((m) => ({ label: `${m.machineCode} (Lot ${m.lotCode})`, value: String(m.id) })),
);

const lotSettingReady = computed(() => props.item.rollsPerWinder != null && machineOptions.value.length > 0);

const machineKey = ref("");
const lotInput = ref("");
const winderInput = ref("");
const slitterInput = ref("");

/** Satu digit 1-9 (digit terakhir yang diketik menggantikan isi sebelumnya; 0 dan huruf diabaikan). */
const normalizeDigit = (v: string) => {
  const d = v.replace(/\D/g, "").slice(-1);
  return d === "0" ? "" : d;
};

/** Winder 1-999 tampil 3 digit: ketik 1 jadi 001, lalu ketik 1 lagi jadi 011. Kosong bila 0. */
const normalizeWinder = (v: string) => {
  const digits = v.replace(/\D/g, "");
  const n = digits ? Math.min(999, Number(digits)) : 0;
  return n > 0 ? String(n).padStart(3, "0") : "";
};

watch(lotInput, (v) => {
  const next = normalizeDigit(v);
  if (next !== v) lotInput.value = next;
});
watch(slitterInput, (v) => {
  const next = normalizeDigit(v);
  if (next !== v) slitterInput.value = next;
});
watch(winderInput, (v) => {
  const next = normalizeWinder(v);
  if (next !== v) winderInput.value = next;
});

const selectedMachine = computed(() => (props.item.machines ?? []).find((m) => String(m.id) === machineKey.value) || null);

/** Lot No. tanpa width (mis. "215101-01001-1") untuk preview; null bila isian belum lengkap. */
const lotKeyPreview = computed(() => {
  const lotCode = selectedMachine.value?.lotCode;
  if (!lotCode || !lotInput.value || !winderInput.value || !slitterInput.value) return null;
  const winderKey = buildWinderKey({ machineLotCode: lotCode, lotBatch: Number(lotInput.value), winderNo: Number(winderInput.value) }, toDateParts());
  return `${winderKey}-${slitterInput.value}`;
});

/* ---------- Petunjuk lanjutan width untuk winder yang diisi ---------- */

/** Jumlah stiker yang sudah tercetak pada winder roll ini hari ini (dari server); 0 bila belum ada. */
const winderLastWidth = ref(0);
let winderStatusTimer: ReturnType<typeof setTimeout> | undefined;
let winderStatusSeq = 0;

watch([machineKey, lotInput, winderInput, () => props.modelValue], () => {
  clearTimeout(winderStatusTimer);
  winderLastWidth.value = 0;
  const machineId = selectedMachine.value?.id;
  if (!props.modelValue || !machineId || !lotInput.value || !winderInput.value) return;

  const seq = ++winderStatusSeq;
  winderStatusTimer = setTimeout(async () => {
    try {
      const res = await api<{ lastWidth: number }>("/sticker/winder-status", {
        query: { materialItemId: props.item.id, machineId, lotBatch: Number(lotInput.value), winderNo: Number(winderInput.value) },
      });
      if (seq === winderStatusSeq) winderLastWidth.value = res.lastWidth;
    } catch {
      // abaikan: petunjuk bersifat opsional (server tetap menjaga nomor width)
    }
  }, 300);
});

/* ---------- Saran dari cetakan terakhir ---------- */

/** Stiker terakhir untuk material ini (dari server, jadi berlaku lintas PC); null bila belum ada atau format lama. */
const lastSticker = ref<StickerRow | null>(null);

const formatWhen = (iso: string) => new Date(iso).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" });

const pad3 = (n: number | null | undefined) => String(n ?? 0).padStart(3, "0");

/** Winder setelah winder terakhir material ini (mis. 005 -> "006"). Null bila belum ada riwayat atau sudah 999. */
const nextWinderNo = computed(() => {
  const n = lastSticker.value?.winderNo;
  return n != null && n < 999 ? n + 1 : null;
});
const nextWinderText = computed(() => (nextWinderNo.value === null ? "" : pad3(nextWinderNo.value)));

/**
 * Isi mesin, lot, slitter, dan winder dari stiker terakhir material ini. Satu cetakan = satu winder roll,
 * jadi winder disarankan lanjut +1 ("next"); pilih "same" bila winder yang sama dicetak lagi (mis. slitter lain).
 * Nomor winder tidak direset otomatis: tipe/material baru yang mulai dari 001 cukup diketik manual.
 */
const applyLast = (winder: "next" | "same" = "next") => {
  const last = lastSticker.value;
  if (!last || last.lotBatch === null || last.winderNo === null || last.slitterNo === null) return;
  if (last.machineId !== null && machineOptions.value.some((m) => m.value === String(last.machineId))) {
    machineKey.value = String(last.machineId);
  }
  lotInput.value = String(last.lotBatch);
  slitterInput.value = String(last.slitterNo);
  winderInput.value = String(winder === "next" && nextWinderNo.value !== null ? nextWinderNo.value : last.winderNo);
};

/** Ambil stiker terakhir dan isi otomatis. Hanya mengisi bila operator belum mengetik apa pun; gagal pun tidak masalah (hanya saran). */
const loadLastSticker = async () => {
  lastSticker.value = null;
  try {
    const res = await api<Paginated<StickerRow>>("/sticker", { query: { materialItemId: props.item.id, page: 1, limit: 1 } });
    lastSticker.value = res.data[0] ?? null;
    if (!lotInput.value && !winderInput.value && !slitterInput.value) {
      applyLast("next");
      // Material belum pernah dicetak (atau hanya stiker format lama): saran awal winder 001
      if (!winderInput.value) winderInput.value = "1";
    }
  } catch {
    // abaikan: saran bersifat opsional
  }
};

/** Kosong atau bilangan bulat >= 0. */
const isValid = (v: number | string) => v === "" || (Number.isInteger(Number(v)) && Number(v) >= 0);
const toNum = (v: number | string) => (v === "" ? null : Number(v));

const canSubmit = computed(
  () =>
    lotSettingReady.value &&
    lotKeyPreview.value !== null &&
    picId.value !== null &&
    count.value >= minCount.value &&
    count.value <= maxCount.value &&
    winderLastWidth.value + count.value <= MAX_WIDTH_NO &&
    rows.value.every((r) => isValid(r.hole) && isValid(r.addition)),
);

/** Ubah jumlah stiker (dibatasi roll kecil per winder roll ± toleransi); baris isian ditambah/dipotong tanpa menghapus yang sudah diisi. */
const setCount = (n: number) => {
  const next = Math.min(maxCount.value, Math.max(minCount.value, Math.floor(n) || minCount.value));
  while (rows.value.length < next) rows.value.push({ hole: "", addition: "" });
  rows.value.length = next;
  count.value = next;
  previewIndex.value = Math.min(previewIndex.value, next - 1);
};

// Kolom jumlah -> count: kolom kosong dibiarkan (sedang mengetik), selain itu dirapikan oleh setCount
watch(countInput, (v) => {
  if (v === "") return;
  setCount(Number(v));
});

// count -> kolom jumlah: tombol +/- dan pembulatan (mis. 60 jadi 50, 2.5 jadi 2) langsung tampak di kolom
watch(count, (n) => {
  if (Number(countInput.value) !== n) countInput.value = n;
});

const copyFirstRow = () => {
  const first = rows.value[0];
  if (!first) return;
  rows.value.forEach((r) => {
    r.hole = first.hole;
    r.addition = first.addition;
  });
};

/** Opsi untuk ui-select-search; label memuat nama dan username sehingga keduanya bisa dicari. Nilai = id (number). */
const picOptions = computed(() => pics.value.map((p) => ({ label: `${p.fullname} (${p.username})`, value: p.id })));

const selectedPic = computed(() => pics.value.find((p) => p.id === picId.value) || null);

/** Data label untuk preview; Lot No. belum ada karena dibuat server saat cetak. */
const previewSticker = computed<StickerView>(() => {
  const row = rows.value[previewIndex.value] || { hole: "", addition: "" };
  return {
    lotNo: lotKeyPreview.value ? `${lotKeyPreview.value}XX` : "(isi No. Lot)",
    materialCode: props.item.materialCode,
    productName: props.item.productName,
    spec: props.item.spec,
    weight: props.item.weight,
    length: props.item.length,
    unit: props.item.unit,
    manufacturer: props.item.manufacturer,
    paperColor: props.item.paperColor,
    paperColorName: props.item.paperColorName,
    paperSymbol: props.item.paperSymbol,
    hole: toNum(row.hole),
    addition: toNum(row.addition),
    picName: selectedPic.value?.fullname || "-",
  };
});

const close = () => {
  if (!submitting.value) emit("update:modelValue", false);
};

const loadPics = async () => {
  picsLoading.value = true;
  try {
    pics.value = await api<PicOption[]>("/sticker/pics");
  } catch (err: any) {
    toast?.error("Gagal Memuat Daftar PIC", { description: errorMessage(err, "Tidak dapat mengambil daftar PIC dari server.") });
  } finally {
    picsLoading.value = false;
  }
};

// Setiap modal dibuka: kosongkan isian, muat PIC, dan pilih PIC terakhir yang dipakai di PC ini
watch(
  () => props.modelValue,
  async (open) => {
    if (!open) return;
    // Jumlah stiker awal = roll kecil per winder roll; mesin default = opsi pertama (langsung terpilih bila hanya satu)
    const initial = Math.min(maxCount.value, Math.max(minCount.value, defaultCount.value));
    rows.value = Array.from({ length: initial }, () => ({ hole: "", addition: "" }));
    count.value = initial;
    countInput.value = initial;
    previewIndex.value = 0;
    picId.value = null;
    machineKey.value = machineOptions.value[0]?.value ?? "";
    lotInput.value = "";
    winderInput.value = "";
    slitterInput.value = "";

    await Promise.all([loadPics(), loadLastSticker()]);
    const last = Number(localStorage.getItem(LAST_PIC_KEY));
    if (last && pics.value.some((p) => p.id === last)) picId.value = last;
  },
);

const onSubmit = async () => {
  if (!canSubmit.value) return;

  submitting.value = true;
  try {
    const created = await api<StickerRow[]>("/sticker/batch", {
      method: "POST",
      body: {
        materialItemId: props.item.id,
        picId: picId.value,
        machineId: selectedMachine.value?.id,
        lotBatch: Number(lotInput.value),
        winderNo: Number(winderInput.value),
        slitterNo: Number(slitterInput.value),
        items: rows.value.map((r) => ({ hole: toNum(r.hole), addition: toNum(r.addition) })),
      },
    });

    if (picId.value) localStorage.setItem(LAST_PIC_KEY, String(picId.value));
    emit("update:modelValue", false);
    emit("created", created);
  } catch (err: any) {
    console.error("Gagal membuat stiker:", err);
    toast?.error("Gagal Membuat Stiker", { description: errorMessage(err, "Terjadi kesalahan saat membuat stiker.") });
  } finally {
    submitting.value = false;
  }
};
</script>