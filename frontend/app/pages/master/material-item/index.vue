<template>
  <div class="max-w-7xl mx-auto space-y-6 md:space-y-8 px-2 md:px-0">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative z-20">
      <page-header title="Master Material Item" subtitle="Data tetap Material Code & spesifikasi produk untuk label barcode roll" />

      <ui-button variant="brand-navy" :icon="Plus" @click="openCreateModal">Tambah Material Item</ui-button>
    </div>

    <!-- Table -->
    <div class="bg-white backdrop-blur-xl rounded-2xl border border-white/60 shadow-sm w-full min-w-0 overflow-hidden">
      <loading-panel-table v-if="loading" message="Memuat data material item..." />

      <empty-state-table v-else-if="itemList.length === 0" :icon="Package" message="Belum ada master data material item terdaftar." description='Gunakan tombol "Tambah Material Item" untuk menambah data.' />

      <empty-state-table v-else-if="filteredItems.length === 0" :icon="Search" message="Tidak ada material item yang cocok." description="Ubah kata kunci pencarian atau filter status." />

      <div v-else>
        <!-- Filter -->
        <div class="flex flex-col sm:flex-row gap-3 p-4">
          <div class="flex-1">
            <ui-input v-model="searchQuery" type="text" :icon="Search" placeholder="Cari Material Code, Product Name, atau Spec..." />
          </div>
          <div class="sm:w-56">
            <ui-select v-model="statusFilter" :options="statusOptions" />
          </div>
        </div>

        <!-- Tabel -->
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-slate-100 text-xs">
            <thead class="sticky top-0 z-10 bg-brand-blue backdrop-blur-md text-white text-[11px] uppercase font-bold tracking-wider shadow-[0_1px_0_rgba(15,23,42,.05)]">
              <tr>
                <th class="px-3 md:px-5 py-3 md:py-4 text-left w-12">No</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-left">Material Code</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-left">Product Name</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-left">Spec</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-right whitespace-nowrap">Berat (kg)</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-right whitespace-nowrap">Panjang (m)</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-left">Mesin</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-center whitespace-nowrap">Roll / Winder</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-center whitespace-nowrap">Roll / Bal</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-center">Legenda Label</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-center">Status</th>
                <th class="px-3 md:px-5 py-3 md:py-4 text-center w-52">Aksi Kontrol</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-50 text-slate-600">
              <tr v-for="(it, idx) in filteredItems" :key="it.id" class="bg-white hover:bg-slate-50/50 transition-colors" :class="{ 'opacity-60': !it.isActive }">
                <td class="px-3 md:px-5 py-3 md:py-4 font-semibold text-slate-400">{{ idx + 1 }}</td>
                <td class="px-3 md:px-5 py-3 md:py-4 font-bold text-slate-800 font-mono">{{ it.materialCode }}</td>
                <td class="px-3 md:px-5 py-3 md:py-4 font-semibold text-slate-800">{{ it.productName }}</td>
                <td class="px-3 md:px-5 py-3 md:py-4 font-medium">{{ it.spec }}</td>
                <td class="px-3 md:px-5 py-3 md:py-4 text-right font-medium tabular-nums">{{ formatNumber(it.weight) }}</td>
                <td class="px-3 md:px-5 py-3 md:py-4 text-right font-medium tabular-nums">{{ formatNumber(it.length) }}</td>
                <td class="px-3 md:px-5 py-3 md:py-4">
                  <div v-if="it.machines?.length" class="flex flex-wrap gap-1">
                    <ui-badge v-for="m in it.machines" :key="m.id" :variant="m.isActive ? 'blue' : 'slate'" tone="solid">{{ m.machineCode }}</ui-badge>
                  </div>
                  <span v-else class="text-slate-400">-</span>
                </td>
                <td class="px-3 md:px-5 py-3 md:py-4 text-center font-medium tabular-nums whitespace-nowrap">
                  <template v-if="it.rollsPerWinder != null">
                    {{ it.rollsPerWinder }}
                    <span v-if="it.rollsPerWinderTolerance" class="text-slate-400">&plusmn; {{ it.rollsPerWinderTolerance }}</span>
                  </template>
                  <span v-else class="text-slate-400">-</span>
                </td>
                <td class="px-3 md:px-5 py-3 md:py-4 text-center font-medium tabular-nums whitespace-nowrap">
                  <template v-if="it.rollsPerBale != null">
                    {{ it.rollsPerBale }}
                    <span v-if="it.rollsPerBaleTolerance" class="text-slate-400">&plusmn; {{ it.rollsPerBaleTolerance }}</span>
                  </template>
                  <span v-else class="text-slate-400">-</span>
                </td>
                <td class="px-3 md:px-5 py-3 md:py-4">
                  <div class="inline-flex items-center gap-2">
                    <span class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-slate-800 text-slate-800" :style="{ backgroundColor: it.paperColor }">
                      <span v-if="it.paperSymbol" class="inline-flex h-4 w-4 [&>svg]:h-full [&>svg]:w-full" v-html="symbolMarkup(it.paperSymbol)"></span>
                    </span>
                    <span class="font-semibold">{{ it.paperColorName }}</span>
                  </div>
                </td>
                <td class="px-3 md:px-5 py-3 md:py-4 text-center">
                  <ui-badge :variant="it.isActive ? 'emerald' : 'slate'" tone="solid">{{ it.isActive ? "Aktif" : "Nonaktif" }}</ui-badge>
                </td>
                <td class="px-3 md:px-5 py-3 md:py-4 text-center">
                  <div class="flex items-center justify-center gap-1">
                    <ui-button variant="blue" tone="solid" @click="openEditModal(it)">Edit</ui-button>
                    <ui-button :variant="it.isActive ? 'rose' : 'emerald'" tone="solid" :disabled="togglingId === it.id" @click="toggleActive(it)">
                      {{ it.isActive ? "Nonaktifkan" : "Aktifkan" }}
                    </ui-button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Modal Tambah/Edit Material Item -->
    <Teleport to="body">
      <Transition enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0" leave-active-class="transition duration-150 ease-in" leave-to-class="opacity-0">
        <div v-if="isModalOpen" class="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm" @click.self="closeModal">
          <Transition enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0 scale-95" leave-active-class="transition duration-150 ease-in" leave-to-class="opacity-0 scale-95">
            <div v-if="isModalOpen" class="bg-white rounded-3xl p-4 md:p-6 max-w-2xl w-full shadow-2xl border border-slate-100 space-y-4 max-h-[92vh] overflow-y-auto">
              <div class="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div class="flex items-center gap-3 min-w-0">
                  <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-blue to-blue-600 flex items-center justify-center text-white shrink-0">
                    <component :is="isEditMode ? Settings2 : PackagePlus" class="w-4 h-4" />
                  </div>
                  <div class="min-w-0">
                    <h3 class="text-sm font-black text-slate-800 truncate">
                      {{ isEditMode ? "Update Data Material Item" : "Registrasi Material Item Baru" }}
                    </h3>
                    <p class="text-[11px] text-slate-400 font-semibold">Sumber isi label barcode roll</p>
                  </div>
                </div>
                <button @click="closeModal" type="button" class="shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors">
                  <X class="w-4 h-4" />
                </button>
              </div>

              <form @submit.prevent="submitForm" class="space-y-4">
                <form-group label="Material Code (Code No.)">
                  <ui-input v-model="form.materialCode" type="text" required placeholder="Contoh: 360374400" />
                </form-group>

                <div class="grid grid-cols-2 gap-3">
                  <form-group label="Product Name">
                    <ui-input v-model="form.productName" type="text" required placeholder="Contoh: KNI-II-23" />
                  </form-group>

                  <form-group label="Spec">
                    <ui-input v-model="form.spec" type="text" required placeholder="Contoh: 80/mm" />
                  </form-group>
                </div>

                <div class="grid grid-cols-2 gap-3">
                  <form-group label="Berat Standar (kg)">
                    <ui-input v-model="form.weight" type="number" required placeholder="Contoh: 6.44" />
                  </form-group>

                  <form-group label="Panjang Standar (m)">
                    <ui-input v-model="form.length" type="number" required placeholder="Contoh: 3500" />
                  </form-group>
                </div>

                <!-- Setting No. Lot -->
                <div class="space-y-4 rounded-2xl border border-slate-100 bg-slate-50/50 p-3 md:p-4">
                  <p class="text-[11px] font-black uppercase tracking-wider text-slate-500">Setting No. Lot</p>

                  <form-group label="Mesin yang Digunakan">
                    <div v-if="machineList.length === 0" class="text-[11px] font-semibold text-slate-400">Belum ada mesin terdaftar. Tambahkan di Master Mesin terlebih dahulu.</div>
                    <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <label
                        v-for="m in machineList"
                        :key="m.id"
                        class="flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors"
                        :class="[form.machineIds.includes(m.id) ? 'border-brand-navy bg-white text-slate-800' : 'border-slate-200 bg-white text-slate-600', !m.isActive && !form.machineIds.includes(m.id) ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-slate-300']"
                      >
                        <input v-model="form.machineIds" type="checkbox" :value="m.id" :disabled="!m.isActive && !form.machineIds.includes(m.id)" class="h-4 w-4 rounded border-slate-300" />
                        <span class="font-mono">{{ m.machineCode }}</span>
                        <span class="text-slate-400">Lot {{ m.lotCode ?? "-" }}</span>
                        <span v-if="!m.isActive" class="ml-auto text-[10px] text-rose-500">nonaktif</span>
                      </label>
                    </div>
                    <p class="mt-1.5 text-[11px] text-slate-400 font-semibold">Pilih satu atau lebih mesin. Terpilih: {{ form.machineIds.length }}</p>
                  </form-group>

                  <div class="grid grid-cols-2 gap-3">
                    <form-group label="Roll Kecil per Winder Roll">
                      <ui-input v-model="form.rollsPerWinder" type="number" required placeholder="Contoh: 34" />
                    </form-group>
                    <form-group label="Toleransi (±)">
                      <ui-input v-model="form.rollsPerWinderTolerance" type="number" required placeholder="Contoh: 4 (0 = pas)" />
                    </form-group>
                  </div>
                  <p class="text-[11px] text-slate-400 font-semibold">Jumlah roll kecil hasil potong dari satu winder roll (roll besar). Rentang diterima: {{ winderRangeText }}</p>
                </div>

                <!-- Setting Packing: jumlah roll per bal -->
                <div class="space-y-3 rounded-2xl border border-slate-100 bg-slate-50/50 p-3 md:p-4">
                  <p class="text-[11px] font-black uppercase tracking-wider text-slate-500">Setting Packing</p>
                  <div class="grid grid-cols-2 gap-3">
                    <form-group label="Roll per Bal">
                      <ui-input v-model="form.rollsPerBale" type="number" placeholder="Contoh: 10 (kosong = manual)" />
                    </form-group>
                    <form-group label="Toleransi Bal (±)">
                      <ui-input v-model="form.rollsPerBaleTolerance" type="number" placeholder="Contoh: 1 (0 = pas)" />
                    </form-group>
                  </div>
                  <p class="text-[11px] text-slate-400 font-semibold">Jumlah roll kecil dalam satu bal pada packing list (satu bal boleh berisi roll dari beberapa winder). Boleh dikosongkan; bal lalu ditutup manual. Rentang diterima: {{ baleRangeText }}</p>
                </div>

                <form-group label="Warna Legenda Label (Cetak A4)">
                  <div class="space-y-3">
                    <!-- Swatch cepat untuk warna yang umum dipakai -->
                    <div class="flex flex-wrap gap-2">
                      <button
                        v-for="p in colorPresets"
                        :key="p.hex"
                        type="button"
                        :title="p.name"
                        class="w-8 h-8 rounded-full border-2 transition-all"
                        :class="form.paperColor.toUpperCase() === p.hex ? 'border-brand-navy ring-2 ring-brand-navy/30 scale-110' : 'border-slate-300 hover:scale-105'"
                        :style="{ backgroundColor: p.hex }"
                        @click="applyPreset(p)"
                      />
                    </div>

                    <!-- Color picker bebas + nama warna -->
                    <div class="flex items-center gap-3">
                      <input v-model="form.paperColor" type="color" aria-label="Pilih warna legenda" class="h-10 w-14 shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white p-1" />
                      <div class="flex-1">
                        <ui-input v-model="form.paperColorName" type="text" required placeholder="Nama warna, contoh: Kuning" />
                      </div>
                    </div>
                    <p class="text-[11px] text-slate-400 font-semibold">Kode: {{ form.paperColor.toUpperCase() }} &bull; RGB: {{ rgbText }}</p>
                    <p class="text-[11px] text-slate-400 font-semibold">Kertas label semua putih. Warna ini dicetak sebagai legenda pada label saat memakai kertas A4; nama warna selalu tercetak sebagai teks.</p>
                  </div>
                </form-group>

                <form-group label="Simbol Legenda (Printer Thermal)">
                  <div class="grid grid-cols-6 sm:grid-cols-8 gap-2">
                    <button
                      v-for="s in LABEL_SYMBOLS"
                      :key="s.key"
                      type="button"
                      :disabled="isSymbolTaken(s.key)"
                      :title="symbolTitle(s)"
                      class="flex h-10 items-center justify-center rounded-xl border transition-colors"
                      :class="[form.paperSymbol === s.key ? 'border-brand-navy bg-brand-navy/5 ring-2 ring-brand-navy/30 text-slate-900' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300', isSymbolTaken(s.key) ? 'cursor-not-allowed opacity-25' : '']"
                      @click="form.paperSymbol = s.key"
                    >
                      <span class="inline-flex h-5 w-5 [&>svg]:h-full [&>svg]:w-full" v-html="symbolMarkup(s.key)"></span>
                    </button>
                  </div>
                  <p class="mt-1.5 text-[11px] text-slate-400 font-semibold">
                    {{ form.paperSymbol ? `Dipilih: ${symbolName(form.paperSymbol)}.` : "Pilih satu simbol." }} Simbol yang redup sudah dipakai material lain. Printer thermal tidak bisa mencetak warna, jadi simbol inilah yang membedakan material.
                  </p>
                </form-group>

                <!-- Footer Buttons -->
                <div class="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                  <ui-button variant="slate" tone="solid" @click="closeModal" :disabled="isSubmitting">Batal</ui-button>
                  <ui-button variant="brand-navy" :icon="isSubmitting ? SpinningLoader : undefined" :class="isSubmitting ? 'opacity-70 pointer-events-none' : ''" @click="submitForm" :disabled="isSubmitting">{{ isSubmitText }}</ui-button>
                </div>
              </form>
            </div>
          </Transition>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, h } from "vue";
import { toast } from "vue-sonner";
import { Plus, Search, Settings2, Package, PackagePlus, X, Loader2 } from "@lucide/vue";
import { LABEL_SYMBOLS, symbolMarkup, symbolName } from "~/composable/labelSymbols";
import type { LabelSymbol } from "~/composable/labelSymbols";

useHead({ title: "Master Material Item" });

// ui-button meneruskan class ukuran ke ikon secara otomatis (fallthrough attrs),
// jadi wrapper ini cukup nambahin animate-spin tanpa perlu ubah ui-button.
const SpinningLoader = () => h(Loader2, { class: "animate-spin" });

const config = useRuntimeConfig();
const tokenCookie = useCookie("qc_checksheet_token");

// Pilihan cepat warna kertas; warna lain bisa dipilih bebas lewat color picker
const colorPresets = [
  { name: "Kuning", hex: "#F6D35B" },
  { name: "Putih", hex: "#FFFFFF" },
  { name: "Biru", hex: "#7FB2E5" },
  { name: "Hijau", hex: "#8FD19E" },
  { name: "Merah", hex: "#E57373" },
  { name: "Abu-abu", hex: "#BDBDBD" },
];

const statusOptions = [
  { label: "Semua Status", value: "ALL" },
  { label: "Aktif", value: "ACTIVE" },
  { label: "Nonaktif", value: "INACTIVE" },
];

interface MaterialItemPayload {
  id: number;
  materialCode: string;
  productName: string;
  spec: string;
  weight: number;
  length: number;
  paperColor: string; // hex #RRGGBB
  paperColorName: string;
  paperSymbol: string | null; // null = data lama yang belum dipilih
  machines: MachineOption[];
  rollsPerWinder: number | null; // null = data lama yang belum dilengkapi
  rollsPerWinderTolerance: number;
  rollsPerBale: number | null; // null = belum disetting (bal ditutup manual)
  rollsPerBaleTolerance: number;
  isActive: boolean;
}

interface MachineOption {
  id: number;
  machineCode: string;
  lotCode: string | null;
  isActive: boolean;
}

// Daftar mesin untuk pilihan di form (termasuk nonaktif agar mesin lama yang sudah terpasang tetap terlihat)
const machineList = ref<MachineOption[]>([]);
const itemList = ref<MaterialItemPayload[]>([]);
const loading = ref(false);
const togglingId = ref<number | null>(null);

// Filter dijalankan di sisi klien karena jumlah material item relatif sedikit
const searchQuery = ref("");
const statusFilter = ref("ALL");

const isModalOpen = ref(false);
const isEditMode = ref(false);
const selectedItemId = ref<number | null>(null);
const isSubmitting = ref(false);

// Berat dan panjang ikut tipe input (bisa string); diubah ke number saat submit
const emptyForm = () => ({
  materialCode: "",
  productName: "",
  spec: "",
  weight: "" as string | number,
  length: "" as string | number,
  paperColor: "#F6D35B",
  paperColorName: "Kuning",
  paperSymbol: "",
  machineIds: [] as number[],
  rollsPerWinder: "" as string | number,
  rollsPerWinderTolerance: 0 as string | number,
  rollsPerBale: "" as string | number,
  rollsPerBaleTolerance: 0 as string | number,
});
const form = ref(emptyForm());

/** Rentang jumlah roll kecil per winder roll yang diterima, mis. "3 - 5 roll" atau "4 roll (pas)". */
const winderRangeText = computed(() => {
  const rolls = Number(form.value.rollsPerWinder);
  const tol = Number(form.value.rollsPerWinderTolerance) || 0;
  if (!rolls) return "-";
  return tol > 0 ? `${rolls - tol} - ${rolls + tol} roll` : `${rolls} roll (pas)`;
});

/** Rentang jumlah roll per bal yang diterima; "-" bila belum diisi. */
const baleRangeText = computed(() => {
  const rolls = Number(form.value.rollsPerBale);
  const tol = Number(form.value.rollsPerBaleTolerance) || 0;
  if (!rolls) return "-";
  return tol > 0 ? `${rolls - tol} - ${rolls + tol} roll` : `${rolls} roll (pas)`;
});

const isSubmitText = computed(() => {
  if (isSubmitting.value) return "Menyimpan...";
  return isEditMode.value ? "Simpan Perubahan" : "Daftarkan Material Item";
});

/** Tampilan RGB dari kode hex yang dipilih, mis. "246, 211, 91". */
const rgbText = computed(() => {
  const hex = form.value.paperColor.replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) return "-";
  const n = parseInt(hex, 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
});

const applyPreset = (preset: { name: string; hex: string }) => {
  form.value.paperColor = preset.hex;
  form.value.paperColorName = preset.name;
};

const filteredItems = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return itemList.value.filter((it) => {
    if (statusFilter.value === "ACTIVE" && !it.isActive) return false;
    if (statusFilter.value === "INACTIVE" && it.isActive) return false;
    if (!q) return true;
    return [it.materialCode, it.productName, it.spec].some((v) => v?.toLowerCase().includes(q));
  });
});

onMounted(async () => {
  await Promise.all([fetchItems(), fetchMachines(), fetchUsedSymbols()]);
});

// Simbol legenda yang sudah dipakai material (dari backend, mencakup semua material termasuk nonaktif)
const usedSymbols = ref<{ symbol: string; materialItemId: number; materialCode: string }[]>([]);

const fetchUsedSymbols = async () => {
  try {
    const res: any = await $fetch("/material-item/symbols/used", {
      baseURL: config.public.apiBaseUrl,
      method: "GET",
      headers: { Authorization: `Bearer ${tokenCookie.value}` },
    });
    usedSymbols.value = res;
  } catch (err: any) {
    console.error("Gagal memuat simbol yang terpakai:", err);
  }
};

/** Simbol sudah dipakai material lain (simbol milik material yang sedang diedit tetap bisa dipilih). */
const isSymbolTaken = (key: string) => usedSymbols.value.some((u) => u.symbol === key && u.materialItemId !== selectedItemId.value);

const symbolTitle = (s: LabelSymbol) => {
  const owner = usedSymbols.value.find((u) => u.symbol === s.key && u.materialItemId !== selectedItemId.value);
  return owner ? `${s.name} (dipakai ${owner.materialCode})` : s.name;
};

const fetchMachines = async () => {
  try {
    const res: any = await $fetch("/machine", {
      baseURL: config.public.apiBaseUrl,
      method: "GET",
      headers: { Authorization: `Bearer ${tokenCookie.value}` },
    });
    machineList.value = res;
  } catch (err: any) {
    console.error("Gagal memuat daftar mesin:", err);
    toast?.error("Gagal Memuat Data Mesin", {
      description: err.data?.message || "Pilihan mesin untuk setting No. Lot tidak dapat dimuat.",
    });
  }
};

const fetchItems = async () => {
  loading.value = true;
  try {
    const res: any = await $fetch("/material-item", {
      baseURL: config.public.apiBaseUrl,
      method: "GET",
      headers: { Authorization: `Bearer ${tokenCookie.value}` },
    });
    itemList.value = res;
  } catch (err: any) {
    console.error("Gagal memuat daftar material item:", err);
    toast?.error("Gagal Memuat Data Material Item", {
      description: err.data?.message || "Terjadi kesalahan saat mengambil daftar material item dari server.",
    });
  } finally {
    loading.value = false;
  }
};

const openCreateModal = () => {
  isEditMode.value = false;
  selectedItemId.value = null;
  form.value = emptyForm();
  isModalOpen.value = true;
};

const openEditModal = (item: MaterialItemPayload) => {
  isEditMode.value = true;
  selectedItemId.value = item.id;
  form.value = {
    materialCode: item.materialCode,
    productName: item.productName,
    spec: item.spec,
    weight: item.weight,
    length: item.length,
    paperColor: item.paperColor,
    paperColorName: item.paperColorName,
    paperSymbol: item.paperSymbol ?? "",
    machineIds: (item.machines ?? []).map((m) => m.id),
    rollsPerWinder: item.rollsPerWinder ?? "",
    rollsPerWinderTolerance: item.rollsPerWinderTolerance ?? 0,
    rollsPerBale: item.rollsPerBale ?? "",
    rollsPerBaleTolerance: item.rollsPerBaleTolerance ?? 0,
  };
  isModalOpen.value = true;
};

const closeModal = () => {
  isModalOpen.value = false;
};

const submitForm = async () => {
  // Validasi setting No. Lot di sisi klien (backend tetap memvalidasi ulang)
  const rolls = Number(form.value.rollsPerWinder);
  const tolerance = Number(form.value.rollsPerWinderTolerance) || 0;
  if (form.value.machineIds.length === 0) {
    toast?.error("Mesin Belum Dipilih", { description: "Pilih minimal satu mesin yang digunakan untuk material ini." });
    return;
  }
  if (!form.value.paperSymbol) {
    toast?.error("Simbol Belum Dipilih", { description: "Pilih satu simbol legenda untuk label thermal." });
    return;
  }
  if (!Number.isInteger(rolls) || rolls < 1) {
    toast?.error("Jumlah Roll Kecil Tidak Valid", { description: "Isi dengan bilangan bulat minimal 1." });
    return;
  }
  if (!Number.isInteger(tolerance) || tolerance < 0 || tolerance >= rolls) {
    toast?.error("Toleransi Tidak Valid", { description: "Toleransi harus bilangan bulat 0 atau lebih, dan lebih kecil dari jumlah roll kecil per winder roll." });
    return;
  }

  // Setting packing opsional: kosong = bal ditutup manual
  const baleRaw = String(form.value.rollsPerBale ?? "").trim();
  const bale = baleRaw === "" ? null : Number(baleRaw);
  const baleTolerance = Number(form.value.rollsPerBaleTolerance) || 0;
  if (bale !== null && (!Number.isInteger(bale) || bale < 1)) {
    toast?.error("Jumlah Roll per Bal Tidak Valid", { description: "Isi dengan bilangan bulat minimal 1, atau kosongkan." });
    return;
  }
  if (bale !== null && (!Number.isInteger(baleTolerance) || baleTolerance < 0 || baleTolerance >= bale)) {
    toast?.error("Toleransi Bal Tidak Valid", { description: "Toleransi harus bilangan bulat 0 atau lebih, dan lebih kecil dari jumlah roll per bal." });
    return;
  }

  isSubmitting.value = true;
  try {
    const payload = {
      materialCode: form.value.materialCode.trim(),
      productName: form.value.productName.trim(),
      spec: form.value.spec.trim(),
      weight: Number(form.value.weight),
      length: Number(form.value.length),
      paperColor: form.value.paperColor.toUpperCase(),
      paperColorName: form.value.paperColorName.trim(),
      paperSymbol: form.value.paperSymbol,
      machineIds: form.value.machineIds,
      rollsPerWinder: rolls,
      rollsPerWinderTolerance: tolerance,
      rollsPerBale: bale,
      rollsPerBaleTolerance: bale === null ? 0 : baleTolerance,
    };

    if (isEditMode.value && selectedItemId.value) {
      await $fetch(`/material-item/${selectedItemId.value}`, {
        baseURL: config.public.apiBaseUrl,
        method: "PATCH",
        body: payload,
        headers: { Authorization: `Bearer ${tokenCookie.value}` },
      });

      toast?.success("Material Item Diperbarui", {
        description: `Data material item "${payload.materialCode}" berhasil diperbarui.`,
      });
    } else {
      await $fetch("/material-item", {
        baseURL: config.public.apiBaseUrl,
        method: "POST",
        body: payload,
        headers: { Authorization: `Bearer ${tokenCookie.value}` },
      });

      toast?.success("Material Item Berhasil Terdaftar", {
        description: `Material item baru "${payload.materialCode}" telah ditambahkan ke master.`,
      });
    }

    closeModal();
    await Promise.all([fetchItems(), fetchUsedSymbols()]);
  } catch (err: any) {
    console.error("Gagal memproses data material item:", err);
    // Validasi backend bisa berupa array pesan; gabungkan agar terbaca di toast
    const msg = Array.isArray(err.data?.message) ? err.data.message.join(", ") : err.data?.message;
    toast?.error("Gagal Menyimpan Data", {
      description: msg || "Terjadi kesalahan sistem saat memproses data material item.",
    });
  } finally {
    isSubmitting.value = false;
  }
};

/** Aktifkan/nonaktifkan material item; tidak dihapus agar riwayat label tetap utuh. */
const toggleActive = async (item: MaterialItemPayload) => {
  togglingId.value = item.id;
  const next = !item.isActive;
  try {
    await $fetch(`/material-item/${item.id}/active`, {
      baseURL: config.public.apiBaseUrl,
      method: "PATCH",
      body: { isActive: next },
      headers: { Authorization: `Bearer ${tokenCookie.value}` },
    });

    toast?.success(next ? "Material Item Diaktifkan" : "Material Item Dinonaktifkan", {
      description: `Material item "${item.materialCode}" ${next ? "kembali tersedia untuk cetak label." : "tidak lagi muncul untuk operator."}`,
    });
    await fetchItems();
  } catch (err: any) {
    console.error("Gagal mengubah status material item:", err);
    toast?.error("Gagal Mengubah Status", {
      description: err.data?.message || "Status material item tidak dapat diubah. Silakan coba lagi.",
    });
  } finally {
    togglingId.value = null;
  }
};

const formatNumber = (n: number) => Number(n).toLocaleString("id-ID", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
</script>
