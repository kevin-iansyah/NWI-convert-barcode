<template>
  <div class="max-w-5xl mx-auto space-y-6 md:space-y-8 px-2 md:px-0">
    <!-- Header -->
    <page-header title="Konversi Kode" subtitle="Ubah Material Code menjadi Barcode atau QR Code, lalu unduh sebagai gambar" />

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
      <!-- Pengaturan -->
      <div class="bg-white backdrop-blur-xl rounded-2xl border border-white/60 shadow-sm p-4 md:p-6 space-y-5 min-w-0">
        <div>
          <ui-label>Material Code</ui-label>
          <div class="flex items-center gap-2">
            <div class="flex-1">
              <ui-input v-model="text" type="text" placeholder="Contoh: 360374500" aria-label="Material Code" />
            </div>
            <ui-button type="button" variant="slate" tone="solid" :icon="Eraser" icon-only :disabled="!text" aria-label="Hapus isian" @click="text = ''"> </ui-button>
          </div>
          <p class="mt-1.5 text-[11px] text-slate-400 font-semibold">Isi kode sama persis dengan yang diketik. Kode pada stiker berisi Material Code dan Lot No., sedangkan halaman ini hanya Material Code.</p>
        </div>

        <div class="flex flex-wrap items-end gap-x-6 gap-y-4">
          <div>
            <ui-label>Jenis Kode</ui-label>
            <div class="inline-flex rounded-xl border border-slate-200 overflow-hidden">
              <button v-for="k in kinds" :key="k.value" type="button" class="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold transition-colors" :class="kind === k.value ? 'bg-brand-navy text-white' : 'bg-white text-slate-500 hover:bg-slate-50'" @click="kind = k.value">
                <component :is="k.icon" class="w-4 h-4" />
                {{ k.label }}
              </button>
            </div>
          </div>

          <div v-if="kind === 'BAR'">
            <ui-label>Tinggi Bar</ui-label>
            <div class="inline-flex rounded-xl border border-slate-200 overflow-hidden">
              <button v-for="h in barHeights" :key="h.value" type="button" class="px-4 py-2.5 text-xs font-bold transition-colors" :class="barHeightKey === h.value ? 'bg-brand-navy text-white' : 'bg-white text-slate-500 hover:bg-slate-50'" @click="barHeightKey = h.value">
                {{ h.label }}
              </button>
            </div>
          </div>

          <div>
            <ui-label>Ukuran Gambar PNG</ui-label>
            <div class="inline-flex rounded-xl border border-slate-200 overflow-hidden">
              <button v-for="s in sizes" :key="s.value" type="button" class="px-4 py-2.5 text-xs font-bold transition-colors" :class="sizeKey === s.value ? 'bg-brand-navy text-white' : 'bg-white text-slate-500 hover:bg-slate-50'" @click="sizeKey = s.value">
                {{ s.label }}
              </button>
            </div>
          </div>
        </div>

        <ui-alert variant="blue" :icon="Info" description="Gambar dibuat di browser dan tidak disimpan di server. SVG cocok untuk dicetak berukuran besar karena tetap tajam; PNG cocok untuk ditempel ke dokumen." />
      </div>

      <!-- Hasil -->
      <div class="bg-white backdrop-blur-xl rounded-2xl border border-white/60 shadow-sm p-4 md:p-6 space-y-4 min-w-0">
        <div class="flex items-center justify-between gap-3">
          <h3 class="text-sm font-black text-slate-800">Hasil</h3>
          <span v-if="result.svg" class="truncate font-mono text-[11px] font-semibold text-slate-400">{{ cleanText }}</span>
        </div>

        <ui-alert v-if="result.error" variant="amber" :icon="Info" :description="result.error" />

        <div class="flex items-center justify-center rounded-2xl border border-slate-100 bg-slate-50 p-4 min-h-[16rem]">
          <!-- Latar putih agar tetap terbaca di mode gelap -->
          <div v-if="result.svg" class="bg-white p-3 rounded-lg shadow-sm" :class="kind === 'QR' ? 'w-56 h-56' : 'w-full max-w-md h-44'" v-html="result.svg"></div>
          <p v-else class="text-xs font-semibold text-slate-400 text-center">Ketik Material Code untuk melihat hasilnya di sini.</p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <ui-button variant="brand-navy" tone="solid" :icon="Download" :class="!result.svg ? 'opacity-60 pointer-events-none' : ''" :disabled="!result.svg" @click="downloadPng">Unduh PNG</ui-button>
          <ui-button variant="slate" tone="solid" :icon="Download" :class="!result.svg ? 'opacity-60 pointer-events-none' : ''" :disabled="!result.svg" @click="downloadSvg">Unduh SVG</ui-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { toast } from "vue-sonner";
import bwipjs from "bwip-js";
import { Barcode, Download, Eraser, Info, QrCode } from "@lucide/vue";
import type { LabelCodeKind } from "~/types/labelTypes";

useHead({ title: "Konversi Kode" });

type SizeKey = "S" | "M" | "L";

const text = ref("");
// QR sebagai pilihan awal, sama seperti kode pada label
const kind = ref<LabelCodeKind>("QR");
const sizeKey = ref<SizeKey>("M");
const barHeightKey = ref<"N" | "T" | "X">("T");

const kinds = [
  { label: "QR Code", value: "QR" as const, icon: QrCode },
  { label: "Barcode (Code 39)", value: "BAR" as const, icon: Barcode },
];

/** Tinggi bar Code 39 (mm di bwip-js). Code 39 lebih lebar dari Code 128 untuk isi yang sama, jadi bar dibuat cukup tinggi agar mudah dipindai. */
const barHeights = [
  { label: "Normal", value: "N" as const, mm: 15 },
  { label: "Tinggi", value: "T" as const, mm: 22 },
  { label: "Sangat tinggi", value: "X" as const, mm: 32 },
];

const sizes = [
  { label: "Kecil", value: "S" as const },
  { label: "Sedang", value: "M" as const },
  { label: "Besar", value: "L" as const },
];

/** Piksel per modul (kotak/garis terkecil) untuk PNG; makin besar makin tajam dan makin besar ukuran gambarnya. */
const PNG_SCALE: Record<LabelCodeKind, Record<SizeKey, number>> = {
  BAR: { S: 2, M: 4, L: 6 },
  QR: { S: 4, M: 8, L: 14 },
};

const cleanText = computed(() => text.value.trim());

/** Tipe opsi bwip-js (diambil dari tipe pustakanya, jadi QR dan barcode sama-sama dianggap opsi yang sah). */
type BwipOptions = Parameters<typeof bwipjs.toSVG>[0];

/** Opsi bwip-js untuk jenis kode terpilih; scale menentukan ukuran gambar. */
const buildOptions = (scale: number): BwipOptions => {
  const base = { text: cleanText.value, scale, backgroundcolor: "FFFFFF" };
  if (kind.value === "QR") {
    return { ...base, bcid: "qrcode", eclevel: "M", paddingwidth: 4, paddingheight: 4 } as BwipOptions;
  }
  const height = barHeights.find((h) => h.value === barHeightKey.value)?.mm ?? 22;
  return { ...base, bcid: "code39", height, includetext: false, paddingwidth: 10, paddingheight: 6 } as BwipOptions;
};

/** Pratinjau SVG; error diisi bila isian tidak bisa dibuat kodenya. */
const result = computed(() => {
  const value = cleanText.value;
  if (!value) return { svg: "", error: "" };

  if (kind.value === "BAR" && !/^[0-9A-Z\-. $/+%]+$/.test(value)) {
    return {
      svg: "",
      error: /[a-z]/.test(value)
        ? "Code 39 tidak mendukung huruf kecil. Ketik dengan huruf BESAR atau gunakan QR Code."
        : "Code 39 hanya mendukung huruf BESAR (A-Z), angka, spasi, dan simbol - . $ / + %. Gunakan QR Code untuk karakter lain.",
    };
  }

  try {
    const svg = bwipjs.toSVG(buildOptions(2));
    // Penuhi kotak pratinjau; QR tetap persegi, barcode menyesuaikan lebar
    return { svg: svg.replace("<svg ", '<svg width="100%" height="100%" preserveAspectRatio="xMidYMid meet" '), error: "" };
  } catch (err: any) {
    console.error("Gagal membuat kode:", err);
    return { svg: "", error: "Kode tidak bisa dibuat dari isian ini. Periksa kembali Material Code." };
  }
});

/** Nama file aman: Material Code + jenis kode. */
const fileBase = computed(() => `${cleanText.value.replace(/[^\w.-]+/g, "_").slice(0, 60) || "kode"}_${kind.value === "QR" ? "qr" : "code39"}`);

const saveBlob = (blob: Blob, name: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const downloadPng = () => {
  if (!result.value.svg) return;
  try {
    const canvas = document.createElement("canvas");
    bwipjs.toCanvas(canvas, buildOptions(PNG_SCALE[kind.value][sizeKey.value]) as unknown as Parameters<typeof bwipjs.toCanvas>[1]);
    canvas.toBlob((blob) => {
      if (!blob) {
        toast?.error("Gagal Membuat Gambar", { description: "Browser tidak bisa menghasilkan file PNG." });
        return;
      }
      saveBlob(blob, `${fileBase.value}.png`);
      toast?.success("PNG Diunduh", { description: `${fileBase.value}.png (${canvas.width} × ${canvas.height} px)` });
    }, "image/png");
  } catch (err: any) {
    console.error("Gagal membuat PNG:", err);
    toast?.error("Gagal Membuat Gambar", { description: "Terjadi kesalahan saat membuat file PNG." });
  }
};

const downloadSvg = () => {
  if (!result.value.svg) return;
  try {
    const svg = bwipjs.toSVG(buildOptions(PNG_SCALE[kind.value][sizeKey.value]));
    saveBlob(new Blob([svg], { type: "image/svg+xml" }), `${fileBase.value}.svg`);
    toast?.success("SVG Diunduh", { description: `${fileBase.value}.svg` });
  } catch (err: any) {
    console.error("Gagal membuat SVG:", err);
    toast?.error("Gagal Membuat Gambar", { description: "Terjadi kesalahan saat membuat file SVG." });
  }
};
</script>