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
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <form-group label="Jumlah Stiker">
                  <div class="flex items-center gap-2">
                    <ui-button type="button" variant="slate" tone="solid" :icon="Minus" icon-only :disabled="count <= 1" @click="setCount(count - 1)"> </ui-button>
                    <ui-input v-model="countInput" type="number" min="1" :max="MAX_COUNT" />
                    <ui-button type="button" variant="slate" tone="solid" :icon="Plus" icon-only :disabled="count >= MAX_COUNT" @click="setCount(count + 1)"> </ui-button>
                  </div>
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
                    <thead class="sticky top-0 bg-slate-50 text-[11px] uppercase font-bold tracking-wider text-slate-500">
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
                <p class="text-[10px] font-black text-slate-400 tracking-widest uppercase">Preview stiker {{ previewIndex + 1 }} dari {{ count }}</p>
                <div class="flex items-center gap-1">
                  <ui-button variant="slate" tone="solid" :icon="ChevronLeft" icon-only :disabled="previewIndex <= 0" @click="previewIndex--"> </ui-button>
                  <ui-button variant="slate" tone="solid" :icon="ChevronRight" icon-only :disabled="previewIndex >= count - 1" @click="previewIndex++"> </ui-button>
                </div>
              </div>

              <div class="overflow-auto rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-3">
                <label-sticker :sticker="previewSticker" :kind="config.kind" :width-mm="config.widthMm" :height-mm="config.heightMm" />
              </div>

              <div class="flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2.5 text-xs font-semibold text-amber-800">
                <span class="w-4 h-4 rounded-full border border-slate-300 shrink-0" :style="{ backgroundColor: item.paperColor }"></span>
                <span>
                  Pastikan kertas label terpasang: <strong>{{ item.paperColorName }}</strong>
                </span>
              </div>
              <p class="text-[11px] text-slate-400 font-semibold">Lot No. dibuat otomatis oleh sistem saat dicetak, jadi di preview masih "(otomatis)".</p>
            </div>
          </div>

          <!-- Konfirmasi jumlah besar -->
          <ui-alert v-if="needsConfirm" variant="amber" :icon="Info">
            <template #description>
              Anda akan mencetak <strong>{{ count }} stiker</strong>. Lanjutkan?
            </template>
          </ui-alert>

          <!-- Footer -->
          <div class="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
            <ui-button variant="slate" tone="soft" :disabled="submitting" @click="needsConfirm ? (needsConfirm = false) : close()">{{ needsConfirm ? "Kembali" : "Batal" }}</ui-button>
            <ui-button variant="brand-navy" :icon="submitting ? SpinningLoader : Printer" :class="!canSubmit || submitting ? 'opacity-60 pointer-events-none' : ''" :disabled="!canSubmit || submitting" @click="onSubmit">
              {{ submitting ? "Mencetak..." : needsConfirm ? `Ya, Cetak ${count} Stiker` : `Cetak ${count} Stiker` }}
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
import type { MaterialItemRow, PicOption, StickerRow, StickerView } from "~/types/labelTypes";

const props = defineProps<{
  modelValue: boolean;
  item: MaterialItemRow;
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: boolean): void;
  /** Dipanggil setelah stiker berhasil dibuat di server (lengkap dengan Lot No.), siap dicetak. */
  (e: "created", stickers: StickerRow[]): void;
}>();

/** Batas atas per cetak (samakan dengan MAX_STICKERS_PER_BATCH di backend) dan batas konfirmasi. */
const MAX_COUNT = 50;
const CONFIRM_ABOVE = 10;
const LAST_PIC_KEY = "label_last_pic";

const api = useApi();
const { config } = useLabelConfig();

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
const needsConfirm = ref(false);
const submitting = ref(false);

/** Kosong atau bilangan bulat >= 0. */
const isValid = (v: number | string) => v === "" || (Number.isInteger(Number(v)) && Number(v) >= 0);
const toNum = (v: number | string) => (v === "" ? null : Number(v));

const canSubmit = computed(() => picId.value !== null && rows.value.every((r) => isValid(r.hole) && isValid(r.addition)));

/** Ubah jumlah stiker; baris isian ditambah/dipotong tanpa menghapus yang sudah diisi. */
const setCount = (n: number) => {
  const next = Math.min(MAX_COUNT, Math.max(1, Math.floor(n) || 1));
  while (rows.value.length < next) rows.value.push({ hole: "", addition: "" });
  rows.value.length = next;
  count.value = next;
  previewIndex.value = Math.min(previewIndex.value, next - 1);
  needsConfirm.value = false;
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
    lotNo: "(otomatis)",
    materialCode: props.item.materialCode,
    productName: props.item.productName,
    spec: props.item.spec,
    weight: props.item.weight,
    length: props.item.length,
    unit: props.item.unit,
    manufacturer: props.item.manufacturer,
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
    rows.value = [{ hole: "", addition: "" }];
    count.value = 1;
    countInput.value = 1;
    previewIndex.value = 0;
    needsConfirm.value = false;
    picId.value = null;

    await loadPics();
    const last = Number(localStorage.getItem(LAST_PIC_KEY));
    if (last && pics.value.some((p) => p.id === last)) picId.value = last;
  },
);

const onSubmit = async () => {
  if (!canSubmit.value) return;
  if (count.value > CONFIRM_ABOVE && !needsConfirm.value) {
    needsConfirm.value = true;
    return;
  }

  submitting.value = true;
  try {
    const created = await api<StickerRow[]>("/sticker/batch", {
      method: "POST",
      body: {
        materialItemId: props.item.id,
        picId: picId.value,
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
    needsConfirm.value = false;
  }
};
</script>
