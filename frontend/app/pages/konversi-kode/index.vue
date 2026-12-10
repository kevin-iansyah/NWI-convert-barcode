<template>
  <div class="max-w-7xl mx-auto space-y-6 md:space-y-8 px-2 md:px-0">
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
    <!-- Unggah Excel (massal) -->
    <div class="bg-white backdrop-blur-xl rounded-2xl border border-white/60 shadow-sm p-4 md:p-6 space-y-4 min-w-0">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="min-w-0">
          <h3 class="text-sm font-black text-slate-800">Unggah Excel (Massal)</h3>
          <p class="mt-1 text-[11px] text-slate-400 font-semibold">Unggah file .xlsx yang memiliki kolom Material Code. Semua kode dikonversi sekaligus dan diunduh dalam satu file ZIP. Jenis kode dan ukuran gambar mengikuti pengaturan di atas.</p>
        </div>
        <div class="flex items-center gap-2">
          <input ref="fileInput" type="file" accept=".xlsx" class="hidden" @change="onFileChange" />
          <ui-button type="button" variant="emerald" tone="solid" :icon="FileSpreadsheet" :disabled="batchBusy" @click="fileInput?.click()">{{ batchItems.length ? "Ganti File" : "Pilih File Excel" }}</ui-button>
          <ui-button v-if="batchItems.length" type="button" variant="slate" tone="solid" :icon="X" icon-only :disabled="batchBusy" aria-label="Hapus file Excel" @click="clearBatch"> </ui-button>
        </div>
      </div>

      <ui-alert v-if="batchError" variant="amber" :icon="Info" :description="batchError" />

      <template v-if="batchItems.length">
        <div class="flex flex-wrap items-end gap-x-6 gap-y-4">
          <div>
            <ui-label>Format di Dalam ZIP</ui-label>
            <div class="inline-flex rounded-xl border border-slate-200 overflow-hidden">
              <button v-for="f in batchFormats" :key="f.value" type="button" class="px-4 py-2.5 text-xs font-bold transition-colors" :class="batchFormat === f.value ? 'bg-brand-navy text-white' : 'bg-white text-slate-500 hover:bg-slate-50'" @click="batchFormat = f.value">
                {{ f.label }}
              </button>
            </div>
          </div>
          <div>
            <ui-label>Nama File</ui-label>
            <div class="inline-flex rounded-xl border border-slate-200 overflow-hidden">
              <button v-for="n in nameModes" :key="n.value" type="button" class="px-4 py-2.5 text-xs font-bold transition-colors" :class="nameMode === n.value ? 'bg-brand-navy text-white' : 'bg-white text-slate-500 hover:bg-slate-50'" @click="nameMode = n.value">
                {{ n.label }}
              </button>
            </div>
          </div>
        </div>

        <div class="flex items-center justify-between gap-3">
          <p class="text-xs font-semibold text-slate-500 truncate">
            <span class="font-black text-slate-700">{{ batchFileName }}</span>
            · {{ validEntries.length }} kode siap diunduh<span v-if="invalidCount"> · {{ invalidCount }} dilewati</span><span v-if="duplicateCount"> · {{ duplicateCount }} duplikat diabaikan</span>
          </p>
        </div>

        <div class="max-h-72 overflow-auto rounded-xl border border-slate-100">
          <table class="w-full text-left text-xs">
            <thead class="sticky top-0 bg-slate-50 text-[11px] font-black text-slate-500">
              <tr>
                <th class="px-3 py-2">No</th>
                <th class="px-3 py-2">Material Code</th>
                <th class="px-3 py-2">Material Name</th>
                <th class="px-3 py-2">Nama File</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(e, i) in batchEntries" :key="i" class="border-t border-slate-100" :class="e.error ? 'bg-amber-50/60' : ''">
                <td class="px-3 py-2 font-semibold text-slate-400">{{ e.no }}</td>
                <td class="px-3 py-2 font-mono font-semibold text-slate-700">{{ e.code }}</td>
                <td class="px-3 py-2 font-semibold text-slate-600">{{ e.name || "-" }}</td>
                <td class="px-3 py-2 font-mono font-semibold" :class="e.error ? 'text-amber-600' : 'text-slate-500'">{{ e.error ? "Dilewati: " + e.error : fileNames(e.base) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <ui-button type="button" variant="brand-navy" tone="solid" :icon="FileArchive" :class="!validEntries.length || batchBusy ? 'opacity-60 pointer-events-none' : ''" :disabled="!validEntries.length || batchBusy" @click="downloadZip">
          {{ batchBusy ? `Memproses ${batchProgress}/${validEntries.length}...` : "Unduh ZIP" }}
        </ui-button>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { toast } from "vue-sonner";
import bwipjs from "bwip-js";
import { Barcode, Download, Eraser, FileArchive, FileSpreadsheet, Info, QrCode, X } from "@lucide/vue";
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
const buildOptions = (scale: number, value: string = cleanText.value): BwipOptions => {
  const base = { text: value, scale, backgroundcolor: "FFFFFF" };
  if (kind.value === "QR") {
    return { ...base, bcid: "qrcode", eclevel: "M", paddingwidth: 4, paddingheight: 4 } as BwipOptions;
  }
  const height = barHeights.find((h) => h.value === barHeightKey.value)?.mm ?? 22;
  return { ...base, bcid: "code39", height, includetext: false, paddingwidth: 10, paddingheight: 6 } as BwipOptions;
};

/** Pesan error bila isian tidak bisa dibuat kodenya pada jenis kode terpilih; kosong bila aman. */
const codeError = (value: string): string => {
  if (kind.value === "BAR" && !/^[0-9A-Z\-. $/+%]+$/.test(value)) {
    return /[a-z]/.test(value) ? "Code 39 tidak mendukung huruf kecil. Ketik dengan huruf BESAR atau gunakan QR Code." : "Code 39 hanya mendukung huruf BESAR (A-Z), angka, spasi, dan simbol - . $ / + %. Gunakan QR Code untuk karakter lain.";
  }
  return "";
};

/** Pratinjau SVG; error diisi bila isian tidak bisa dibuat kodenya. */
const result = computed(() => {
  const value = cleanText.value;
  if (!value) return { svg: "", error: "" };

  const invalid = codeError(value);
  if (invalid) return { svg: "", error: invalid };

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
/* ---------------------------------------------------------------- */
/* Unggah Excel (massal) -> ZIP                                      */
/* ---------------------------------------------------------------- */

type BatchFormat = "PNG" | "SVG";
type NameMode = "CODE" | "CODE_NAME";
interface BatchItem {
  no: string;
  code: string;
  name: string;
}

const batchFormats = [
  { label: "PNG", value: "PNG" as const },
  { label: "SVG", value: "SVG" as const },
];
const nameModes = [
  { label: "Material Code", value: "CODE" as const },
  { label: "Material Code + Nama", value: "CODE_NAME" as const },
];

const fileInput = ref<HTMLInputElement | null>(null);
const batchItems = ref<BatchItem[]>([]);
const batchFileName = ref("");
const batchError = ref("");
const batchBusy = ref(false);
const batchProgress = ref(0);
const duplicateCount = ref(0);
const batchFormat = ref<BatchFormat>("PNG");
const nameMode = ref<NameMode>("CODE");

/** Bersihkan teks agar aman dipakai sebagai nama file. */
const sanitizeName = (s: string, max: number) =>
  s
    .replace(/[^\w.-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, max);

/** Ambil teks dari nilai sel ExcelJS (angka, rumus, rich text, hyperlink). */
const cellText = (v: unknown): string => {
  if (v == null) return "";
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    if (v instanceof Date) return "";
    if ("result" in o) return cellText(o.result);
    if (Array.isArray(o.richText)) return (o.richText as { text: string }[]).map((r) => r.text).join("").trim();
    if ("text" in o) return cellText(o.text);
    return "";
  }
  return String(v).trim();
};

/** Baca file Excel; cari baris judul "Material Code" (dan "Material Name" bila ada) di tiap sheet. */
const parseExcel = async (file: File) => {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await file.arrayBuffer());

  const items: BatchItem[] = [];
  const seen = new Set<string>();
  let duplicates = 0;
  let headerFound = false;

  for (const ws of wb.worksheets) {
    let headerRow = 0;
    let colCode = 0;
    let colName = 0;
    let colNo = 0;

    const maxScan = Math.min(ws.rowCount, 20);
    for (let r = 1; r <= maxScan && !headerRow; r++) {
      ws.getRow(r).eachCell({ includeEmpty: false }, (cell, col) => {
        const t = cellText(cell.value).toLowerCase();
        if (/^material\s*code$/.test(t)) {
          headerRow = r;
          colCode = col;
        }
      });
      if (headerRow) {
        ws.getRow(headerRow).eachCell({ includeEmpty: false }, (cell, col) => {
          const t = cellText(cell.value).toLowerCase();
          if (/^material\s*name$/.test(t)) colName = col;
          if (/^no\.?$/.test(t)) colNo = col;
        });
      }
    }
    if (!headerRow) continue;
    headerFound = true;

    for (let r = headerRow + 1; r <= ws.rowCount; r++) {
      const row = ws.getRow(r);
      const codeCell = row.getCell(colCode);
      // Judul yang di-merge beberapa baris (mis. C2:C3) ikut terbaca di baris bawahnya, jadi lewati sel hasil merge
      if (codeCell.isMerged && codeCell.master !== codeCell) continue;
      const code = cellText(codeCell.value);
      if (!code || /^material\s*code$/i.test(code)) continue;
      if (seen.has(code)) {
        duplicates++;
        continue;
      }
      seen.add(code);
      // Nomor urut diambil dari kolom "No" di Excel; bila tidak ada, pakai urutan baca
      const no = (colNo ? cellText(row.getCell(colNo).value) : "") || String(items.length + 1);
      items.push({ no, code, name: colName ? cellText(row.getCell(colName).value) : "" });
    }
  }

  return { items, duplicates, headerFound };
};

const clearBatch = () => {
  batchItems.value = [];
  batchFileName.value = "";
  batchError.value = "";
  duplicateCount.value = 0;
  batchProgress.value = 0;
  if (fileInput.value) fileInput.value.value = "";
};

const onFileChange = async (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  batchError.value = "";
  if (!/\.xlsx$/i.test(file.name)) {
    batchError.value = "Format file harus .xlsx. Simpan ulang file Excel sebagai .xlsx lalu unggah kembali.";
    input.value = "";
    return;
  }

  try {
    const { items, duplicates, headerFound } = await parseExcel(file);
    if (!headerFound) {
      batchItems.value = [];
      batchError.value = 'Kolom "Material Code" tidak ditemukan. Pastikan ada baris judul bertuliskan Material Code.';
    } else if (!items.length) {
      batchItems.value = [];
      batchError.value = "Tidak ada Material Code yang terisi di bawah judul kolom.";
    } else {
      batchItems.value = items;
      batchFileName.value = file.name;
      duplicateCount.value = duplicates;
    }
  } catch (err: any) {
    console.error("Gagal membaca Excel:", err);
    batchItems.value = [];
    batchError.value = "File Excel tidak bisa dibaca. Pastikan file tidak rusak atau diproteksi password.";
  } finally {
    input.value = "";
  }
};

/** Daftar baris unggahan lengkap dengan nama dasar file (unik) dan error bila tidak bisa dibuat. */
const batchEntries = computed(() => {
  const suffix = kind.value === "QR" ? "qr" : "code39";
  const used = new Map<string, number>();
  return batchItems.value.map((it) => {
    const parts = [sanitizeName(it.no, 10) || String(batchItems.value.indexOf(it) + 1), sanitizeName(it.code, 60) || "kode"];
    if (nameMode.value === "CODE_NAME" && it.name) {
      const n = sanitizeName(it.name, 50);
      if (n) parts.push(n);
    }
    parts.push(suffix);
    let base = parts.join("_");
    const n = used.get(base) ?? 0;
    used.set(base, n + 1);
    if (n > 0) base = `${base}_${n + 1}`;
    return { ...it, base, error: codeError(it.code) };
  });
});

const validEntries = computed(() => batchEntries.value.filter((e) => !e.error));
const invalidCount = computed(() => batchEntries.value.length - validEntries.value.length);

const fileNames = (base: string) => `${base}.${batchFormat.value.toLowerCase()}`;

const canvasToBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));

const downloadZip = async () => {
  if (!validEntries.value.length || batchBusy.value) return;
  batchBusy.value = true;
  batchProgress.value = 0;

  try {
    const JSZip = (await import("jszip")).default;
    const zip = new JSZip();
    const scale = PNG_SCALE[kind.value][sizeKey.value];

    for (const e of validEntries.value) {
      if (batchFormat.value === "PNG") {
        const canvas = document.createElement("canvas");
        bwipjs.toCanvas(canvas, buildOptions(scale, e.code) as unknown as Parameters<typeof bwipjs.toCanvas>[1]);
        const blob = await canvasToBlob(canvas);
        if (!blob) throw new Error(`Gagal membuat PNG untuk ${e.code}`);
        zip.file(fileNames(e.base), blob);
      } else {
        zip.file(fileNames(e.base), bwipjs.toSVG(buildOptions(scale, e.code)));
      }
      batchProgress.value++;
      // beri kesempatan UI memperbarui progres
      await new Promise((r) => setTimeout(r));
    }

    const zipBlob = await zip.generateAsync({ type: "blob", compression: "DEFLATE" });
    const excelBase = sanitizeName(batchFileName.value.replace(/\.xlsx$/i, ""), 60) || "kode";
    const zipName = `${excelBase}_${kind.value === "QR" ? "qr" : "code39"}_${batchFormat.value.toLowerCase()}.zip`;
    saveBlob(zipBlob, zipName);
    toast?.success("ZIP Diunduh", { description: `${zipName} (${validEntries.value.length} file)` });
  } catch (err: any) {
    console.error("Gagal membuat ZIP:", err);
    toast?.error("Gagal Membuat ZIP", { description: "Terjadi kesalahan saat membuat file ZIP." });
  } finally {
    batchBusy.value = false;
  }
};
</script>
