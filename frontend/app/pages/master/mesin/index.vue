<template>
  <div class="max-w-7xl mx-auto space-y-6 md:space-y-8 px-2 md:px-0">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative z-20">
      <page-header title="Master Data Mesin" subtitle="Manajemen Kode & Identitas Mesin untuk Nomor Lot Label Barcode" />

      <ui-button variant="brand-navy" :icon="Plus" @click="openCreateModal">Tambah Mesin Baru</ui-button>
    </div>

    <!-- Table -->
    <div class="bg-white backdrop-blur-xl rounded-2xl border border-white/60 shadow-sm w-full min-w-0 overflow-hidden">
      <loading-panel-table v-if="loading" message="Memuat data mesin..." />

      <empty-state-table v-else-if="machineList.length === 0" :icon="Cog" message="Belum ada master data mesin terdaftar." description='Gunakan tombol "Tambah Mesin Baru" untuk menambah mesin baru.' />

      <div v-else class="overflow-x-auto">
        <table class="min-w-full divide-y divide-slate-100 text-xs">
          <thead class="sticky top-0 z-10 bg-brand-blue backdrop-blur-md text-white text-[11px] uppercase font-bold tracking-wider shadow-[0_1px_0_rgba(15,23,42,.05)]">
            <tr>
              <th class="px-3 md:px-5 py-3 md:py-4 text-left w-12">No</th>
              <th class="px-3 md:px-5 py-3 md:py-4 text-left">Kode Mesin</th>
              <th class="px-3 md:px-5 py-3 md:py-4 text-center w-40 whitespace-nowrap">Kode Lot (2 Digit)</th>
              <th class="px-3 md:px-5 py-3 md:py-4 text-center w-32">Status</th>
              <th class="px-3 md:px-5 py-3 md:py-4 text-left w-56">Terakhir Diperbarui</th>
              <th class="px-3 md:px-5 py-3 md:py-4 text-center w-52">Aksi Kontrol</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-50 text-slate-600">
            <tr v-for="(m, idx) in machineList" :key="m.id" class="bg-white hover:bg-slate-50/50 transition-colors" :class="{ 'opacity-60': !m.isActive }">
              <td class="px-3 md:px-5 py-3 md:py-4 font-semibold text-slate-400">{{ idx + 1 }}</td>
              <td class="px-3 md:px-5 py-3 md:py-4 font-semibold text-slate-800">{{ m.machineCode }}</td>
              <td class="px-3 md:px-5 py-3 md:py-4 text-center">
                <span v-if="m.lotCode" class="font-mono font-bold text-slate-800">{{ m.lotCode }}</span>
                <ui-badge v-else variant="amber" tone="soft">Belum diisi</ui-badge>
              </td>
              <td class="px-3 md:px-5 py-3 md:py-4 text-center">
                <ui-badge :variant="m.isActive ? 'emerald' : 'slate'" tone="soft">{{ m.isActive ? "Aktif" : "Nonaktif" }}</ui-badge>
              </td>
              <td class="px-3 md:px-5 py-3 md:py-4 font-medium text-slate-500">{{ formatDate(m.updatedAt) }}</td>
              <td class="px-3 md:px-5 py-3 md:py-4 text-center">
                <div class="flex items-center justify-center gap-1">
                  <ui-button variant="blue" tone="solid" @click="openEditModal(m)">Edit</ui-button>
                  <ui-button :variant="m.isActive ? 'rose' : 'emerald'" tone="solid" :disabled="togglingId === m.id" @click="toggleActive(m)">
                    {{ m.isActive ? "Nonaktifkan" : "Aktifkan" }}
                  </ui-button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal Tambah/Edit Mesin -->
    <Teleport to="body">
      <Transition enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0" leave-active-class="transition duration-150 ease-in" leave-to-class="opacity-0">
        <div v-if="isModalOpen" class="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm" @click.self="closeModal">
          <Transition enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0 scale-95" leave-active-class="transition duration-150 ease-in" leave-to-class="opacity-0 scale-95">
            <div v-if="isModalOpen" class="bg-white rounded-3xl p-4 md:p-6 max-w-lg w-full shadow-2xl border border-slate-100 space-y-4">
              <div class="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div class="flex items-center gap-3 min-w-0">
                  <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-blue to-blue-600 flex items-center justify-center text-white shrink-0">
                    <component :is="isEditMode ? Settings2 : PlusCircle" class="w-4 h-4" />
                  </div>
                  <div class="min-w-0">
                    <h3 class="text-sm font-black text-slate-800 truncate">
                      {{ isEditMode ? "Update Data Mesin" : "Registrasi Mesin Baru" }}
                    </h3>
                    <p class="text-[11px] text-slate-400 font-semibold">Master Data Mesin Label Barcode</p>
                  </div>
                </div>
                <button @click="closeModal" type="button" class="shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors">
                  <X class="w-4 h-4" />
                </button>
              </div>

              <form @submit.prevent="submitForm" class="space-y-4">
                <form-group label="Kode Mesin:">
                  <ui-input v-model="form.machineCode" type="text" required placeholder="Contoh: MC-001" />
                </form-group>

                <form-group label="Kode Lot (2 Digit):">
                  <ui-input v-model="form.lotCode" type="text" inputmode="numeric" maxlength="2" required placeholder="Contoh: 21" />
                  <p class="mt-1.5 text-[11px] text-slate-400 font-semibold">Dipakai sebagai Machine No. pada nomor lot (bagian pertama, mis. 21 pada 216051-11001-101). Harus unik dan tepat 2 angka.</p>
                </form-group>

                <!-- Footer Buttons -->
                <div class="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                  <ui-button variant="slate" tone="soft" :disabled="isSubmitting" @click="closeModal">Batal</ui-button>
                  <ui-button variant="brand-navy" :icon="isSubmitting ? SpinningLoader : undefined" :class="isSubmitting ? 'opacity-70 pointer-events-none' : ''" :disabled="isSubmitting" @click="submitForm">{{ isSubmitText }}</ui-button>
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
import { Plus, PlusCircle, Settings2, Cog, X, Loader2 } from "@lucide/vue";

useHead({ title: "Master Mesin" });

// ui-button meneruskan class ukuran ke ikon secara otomatis (fallthrough attrs),
// jadi wrapper ini cukup nambahin animate-spin tanpa perlu ubah ui-button.
const SpinningLoader = () => h(Loader2, { class: "animate-spin" });

const config = useRuntimeConfig();
const tokenCookie = useCookie("qc_checksheet_token");

interface MachinePayload {
  id: number;
  machineCode: string;
  lotCode: string | null; // null = mesin lama yang belum dilengkapi
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

const machineList = ref<MachinePayload[]>([]);
const loading = ref(false);
const togglingId = ref<number | null>(null);

const isModalOpen = ref(false);
const isEditMode = ref(false);
const selectedMachineId = ref<number | null>(null);
const isSubmitting = ref(false);

const form = ref({
  machineCode: "",
  lotCode: "",
});

const isSubmitText = computed(() => {
  if (isSubmitting.value) return "Menyimpan...";
  return isEditMode.value ? "Simpan Perubahan" : "Daftarkan Mesin";
});

/** Pesan error dari backend; validasi NestJS bisa berupa array pesan. */
const errMsg = (err: any, fallback: string) => {
  const m = err?.data?.message;
  return Array.isArray(m) ? m.join(", ") : m || fallback;
};

onMounted(async () => {
  await fetchMachines();
});

const fetchMachines = async () => {
  loading.value = true;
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
      description: errMsg(err, "Terjadi kesalahan saat mengambil daftar mesin dari server."),
    });
  } finally {
    loading.value = false;
  }
};

const openCreateModal = () => {
  isEditMode.value = false;
  selectedMachineId.value = null;
  form.value = { machineCode: "", lotCode: "" };
  isModalOpen.value = true;
};

const openEditModal = (machine: MachinePayload) => {
  isEditMode.value = true;
  selectedMachineId.value = machine.id;
  form.value = {
    machineCode: machine.machineCode,
    lotCode: machine.lotCode ?? "",
  };
  isModalOpen.value = true;
};

const closeModal = () => {
  isModalOpen.value = false;
};

const submitForm = async () => {
  const payload = {
    machineCode: form.value.machineCode.trim(),
    lotCode: form.value.lotCode.trim(),
  };

  // Validasi di sisi klien agar pesannya langsung jelas (backend tetap memvalidasi ulang)
  if (!payload.machineCode) {
    toast?.error("Kode Mesin Belum Diisi", { description: "Isi Kode Mesin terlebih dahulu." });
    return;
  }
  if (!/^\d{2}$/.test(payload.lotCode)) {
    toast?.error("Kode Lot Tidak Valid", { description: "Kode Lot harus tepat 2 digit angka, contoh: 21." });
    return;
  }

  isSubmitting.value = true;
  try {
    if (isEditMode.value && selectedMachineId.value) {
      await $fetch(`/machine/${selectedMachineId.value}`, {
        baseURL: config.public.apiBaseUrl,
        method: "PATCH",
        body: payload,
        headers: { Authorization: `Bearer ${tokenCookie.value}` },
      });

      toast?.success("Data Mesin Diperbarui", {
        description: `Data mesin "${payload.machineCode}" berhasil diperbarui.`,
      });
    } else {
      await $fetch("/machine", {
        baseURL: config.public.apiBaseUrl,
        method: "POST",
        body: payload,
        headers: { Authorization: `Bearer ${tokenCookie.value}` },
      });

      toast?.success("Mesin Berhasil Terdaftar", {
        description: `Mesin baru "${payload.machineCode}" telah ditambahkan ke sistem.`,
      });
    }

    closeModal();
    await fetchMachines();
  } catch (err: any) {
    console.error("Gagal memproses data mesin:", err);
    toast?.error("Gagal Menyimpan Data", {
      description: errMsg(err, "Terjadi kesalahan sistem saat memproses data mesin."),
    });
  } finally {
    isSubmitting.value = false;
  }
};

/** Aktifkan/nonaktifkan mesin; tidak dihapus agar riwayat label tetap utuh. */
const toggleActive = async (machine: MachinePayload) => {
  togglingId.value = machine.id;
  const next = !machine.isActive;
  try {
    await $fetch(`/machine/${machine.id}/active`, {
      baseURL: config.public.apiBaseUrl,
      method: "PATCH",
      body: { isActive: next },
      headers: { Authorization: `Bearer ${tokenCookie.value}` },
    });

    toast?.success(next ? "Mesin Diaktifkan" : "Mesin Dinonaktifkan", {
      description: `Mesin "${machine.machineCode}" ${next ? "kembali tersedia untuk dipakai." : "tidak lagi muncul untuk operator."}`,
    });
    await fetchMachines();
  } catch (err: any) {
    console.error("Gagal mengubah status mesin:", err);
    toast?.error("Gagal Mengubah Status", {
      description: errMsg(err, "Status mesin tidak dapat diubah. Silakan coba lagi."),
    });
  } finally {
    togglingId.value = null;
  }
};

const formatDate = (dateStr: string) => {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};
</script>
