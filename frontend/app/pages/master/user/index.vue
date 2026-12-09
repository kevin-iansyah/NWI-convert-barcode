<template>
  <div class="max-w-7xl mx-auto space-y-6 md:space-y-8 px-2 md:px-0">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative z-20">
      <page-header title="Master Data User" subtitle="Otorisasi & Manajemen Akun Sistem Label Barcode Roll" />

      <ui-button variant="brand-navy" :icon="Plus" @click="openCreateModal">Tambah User Baru</ui-button>
    </div>

    <!-- Table -->
    <div class="bg-white backdrop-blur-xl rounded-2xl border border-white/60 shadow-sm w-full min-w-0 overflow-hidden">
      <loading-panel-table v-if="loading" message="Memuat data user..." />

      <empty-state-table v-else-if="userList.length === 0" :icon="Users" message="Belum ada master data user terdaftar." description='Gunakan tombol "Tambah User Baru" untuk menambah user baru.' />

      <div v-else class="overflow-x-auto">
        <table class="min-w-full divide-y divide-slate-100 text-xs">
          <thead class="sticky top-0 z-10 bg-brand-blue backdrop-blur-md text-white text-[11px] uppercase font-bold tracking-wider shadow-[0_1px_0_rgba(15,23,42,.05)]">
            <tr>
              <th class="px-3 md:px-5 py-3 md:py-4 text-left w-12">No</th>
              <th class="px-3 md:px-5 py-3 md:py-4 text-left">Identitas User</th>
              <th class="px-3 md:px-5 py-3 md:py-4 text-left">Alamat Email</th>
              <th class="px-3 md:px-5 py-3 md:py-4 text-center w-40 whitespace-nowrap">Tingkat Jabatan (Role)</th>
              <th class="px-3 md:px-5 py-3 md:py-4 text-center w-44">Aksi Kontrol</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-50 text-slate-600">
            <tr v-for="(u, idx) in userList" :key="u.id" class="bg-white hover:bg-slate-50/50 transition-colors">
              <td class="px-3 md:px-5 py-3 md:py-4 font-semibold text-slate-400">{{ idx + 1 }}</td>
              <td class="px-3 md:px-5 py-3 md:py-4">
                <div class="flex items-center gap-3">
                  <div class="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center font-black text-slate-600 uppercase text-xs">
                    {{ u.username?.substring(0, 2) }}
                  </div>
                  <div class="flex flex-col gap-1">
                    <span class="font-semibold text-slate-800">{{ u.fullname }}</span>
                    <span class="font-medium">{{ u.username }}</span>
                  </div>
                </div>
              </td>
              <td class="px-3 md:px-5 py-3 md:py-4 font-medium text-slate-500">{{ u.email }}</td>
              <td class="px-3 md:px-5 py-3 md:py-4 text-center">
                <ui-badge :variant="getRoleVariant(u.role)" tone="solid">
                  {{ getRoleLabel(u.role) }}
                </ui-badge>
              </td>
              <td class="px-3 md:px-5 py-3  md:py-4 text-center">
                <div class="flex items-center justify-center gap-1">
                  <ui-button variant="blue" tone="solid" @click="openEditModal(u)">Edit</ui-button>
                  <ui-button variant="rose" tone="solid" @click="openDeleteModal(u)">Hapus</ui-button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal Tambah/Edit User-->
    <Teleport to="body">
      <Transition enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0" leave-active-class="transition duration-150 ease-in" leave-to-class="opacity-0">
        <div v-if="isModalOpen" class="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm" @click.self="closeModal">
          <Transition enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0 scale-95" leave-active-class="transition duration-150 ease-in" leave-to-class="opacity-0 scale-95">
            <div v-if="isModalOpen" class="bg-white rounded-3xl p-4 md:p-6 max-w-lg w-full shadow-2xl border border-slate-100 space-y-4">
              <div class="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div class="flex items-center gap-3 min-w-0">
                  <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-blue to-blue-600 border flex items-center justify-center text-white shrink-0">
                    <component :is="isEditMode ? Settings2 : UserPlus" class="w-4 h-4" />
                  </div>
                  <div class="min-w-0">
                    <h3 class="text-sm font-black text-slate-800 truncate">
                      {{ isEditMode ? "Update Profile Kerja User" : "Registrasi Anggota Baru" }}
                    </h3>
                    <p class="text-[11px] text-slate-400 font-semibold">Otoritas Pengendali Data Label Barcode</p>
                  </div>
                </div>
                <button @click="closeModal" type="button" class="shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors">
                  <X class="w-4 h-4" />
                </button>
              </div>

              <form @submit.prevent="submitForm" class="space-y-4">
                <form-group label="Username Akun">
                  <ui-input v-model="form.username" type="text" required placeholder="Contoh: johndoe" />
                </form-group>

                <form-group label="Nama Lengkap">
                  <ui-input v-model="form.fullname" type="text" required placeholder="Contoh: John Doe" />
                </form-group>

                <form-group label="Alamat Email Perusahaan">
                  <ui-input v-model="form.email" type="email" required placeholder="user@company.com" />
                </form-group>

                <form-group :label="isEditMode ? 'Password Baru (Kosongkan jika tidak diubah):' : 'Kata Sandi Masuk (Password):'">
                  <ui-input v-model="form.password" type="password" :required="!isEditMode" placeholder="••••••••" />
                </form-group>

                <form-group label="Tingkat Jabatan Akses (Role)">
                  <ui-select v-model="form.role" :options="roleOptions" />
                </form-group>

                <!-- Footer Buttons -->
                <div class="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                  <ui-button variant="slate" tone="soft" @click="closeModal" :disabled="isSubmitting">Batal</ui-button>
                  <ui-button variant="brand-navy" :icon="isSubmitting ? SpinningLoader : undefined" :class="isSubmitting ? 'opacity-70 pointer-events-none' : ''" @click="submitForm" :disabled="isSubmitting">{{ isSubmitText }}</ui-button>
                </div>
              </form>
            </div>
          </Transition>
        </div>
      </Transition>
    </Teleport>

    <!-- Modal Konfirmasi Hapus User -->
    <confirm-delete-modal v-model="isDeleteModalOpen" :title="`Hapus Pengguna ${targetUserToDelete?.username}?`" :loading="isDeleting" @confirm="confirmDelete">
      Apakah Anda yakin ingin menghapus user
      <strong class="text-slate-800 font-bold">"{{ targetUserToDelete?.username }}"</strong>? Seluruh hak akses akun ini akan dihapus secara permanen dari sistem.
    </confirm-delete-modal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, h } from "vue";
import { toast } from "vue-sonner";
import { Plus, Settings2, UserPlus, Users, X, Loader2 } from "@lucide/vue";

useHead({ title: "Master User" });

// ui-button meneruskan class ukuran ke ikon secara otomatis (fallthrough attrs),
// jadi wrapper ini cukup nambahin animate-spin tanpa perlu ubah ui-button.
const SpinningLoader = () => h(Loader2, { class: "animate-spin" });

const config = useRuntimeConfig();
const tokenCookie = useCookie("qc_checksheet_token");

// Sesuai UserRole enum di backend: SUPER_ADMIN, ADMIN, OPERATOR, PIC
const roleOptions = [
  { label: "SUPER ADMIN (Full Control & Manage User)", value: "SUPER_ADMIN" },
  { label: "ADMIN (Kelola Master Item, Riwayat & Laporan)", value: "ADMIN" },
  { label: "OPERATOR (Akun Login Bersama - Cetak Label)", value: "OPERATOR" },
  { label: "PIC (Karyawan - Hanya Dipilih sebagai Penanggung Jawab Label)", value: "PIC" },
];

interface UserPayload {
  id: number;
  username: string;
  fullname: string;
  email: string;
  role: string;
}

const userList = ref<UserPayload[]>([]);
const loading = ref(false);

const isModalOpen = ref(false);
const isEditMode = ref(false);
const selectedUserId = ref<number | null>(null);
const isSubmitting = ref(false);

const DEFAULT_ROLE = "PIC";

const form = ref({
  username: "",
  fullname: "",
  email: "",
  password: "",
  role: DEFAULT_ROLE,
});

const isDeleteModalOpen = ref(false);
const isDeleting = ref(false);
const targetUserToDelete = ref<UserPayload | null>(null);

const isSubmitText = computed(() => {
  if (isSubmitting.value) return "Menyimpan...";
  return isEditMode.value ? "Simpan Perubahan" : "Daftarkan User";
});

onMounted(async () => {
  await fetchUsers();
});

const fetchUsers = async () => {
  loading.value = true;
  try {
    const res: any = await $fetch("/user", {
      baseURL: config.public.apiBaseUrl,
      method: "GET",
      headers: { Authorization: `Bearer ${tokenCookie.value}` },
    });
    userList.value = res;
  } catch (err: any) {
    console.error("Gagal memuat daftar user:", err);
    toast?.error("Gagal Memuat Data User", {
      description: err.data?.message || "Terjadi kesalahan saat mengambil daftar pengguna dari server.",
    });
  } finally {
    loading.value = false;
  }
};

const openCreateModal = () => {
  isEditMode.value = false;
  selectedUserId.value = null;
  form.value = { username: "", fullname: "", email: "", password: "", role: DEFAULT_ROLE };
  isModalOpen.value = true;
};

const openEditModal = (user: UserPayload) => {
  isEditMode.value = true;
  selectedUserId.value = user.id;
  form.value = {
    username: user.username,
    fullname: user.fullname,
    email: user.email,
    password: "",
    role: user.role,
  };
  isModalOpen.value = true;
};

const closeModal = () => {
  isModalOpen.value = false;
};

const submitForm = async () => {
  isSubmitting.value = true;
  try {
    const payload: any = {
      username: form.value.username,
      fullname: form.value.fullname,
      email: form.value.email,
      role: form.value.role,
    };
    if (form.value.password) payload.password = form.value.password;

    if (isEditMode.value && selectedUserId.value) {
      await $fetch(`/user/${selectedUserId.value}`, {
        baseURL: config.public.apiBaseUrl,
        method: "PATCH",
        body: payload,
        headers: { Authorization: `Bearer ${tokenCookie.value}` },
      });

      toast?.success("Profil User Diperbarui", {
        description: `Data pengguna "${form.value.username}" berhasil diperbarui.`,
      });
    } else {
      await $fetch("/user/register", {
        baseURL: config.public.apiBaseUrl,
        method: "POST",
        body: payload,
        headers: { Authorization: `Bearer ${tokenCookie.value}` },
      });

      toast?.success("User Berhasil Terdaftar", {
        description: `Pengguna baru "${form.value.username}" telah ditambahkan ke sistem.`,
      });
    }

    closeModal();
    await fetchUsers();
  } catch (err: any) {
    console.error("Gagal memproses data user:", err);
    toast?.error("Gagal Menyimpan Data", {
      description: err.data?.message || "Terjadi kesalahan sistem saat memproses data user.",
    });
  } finally {
    isSubmitting.value = false;
  }
};

const openDeleteModal = (user: UserPayload) => {
  targetUserToDelete.value = user;
  isDeleteModalOpen.value = true;
};

const closeDeleteModal = () => {
  isDeleteModalOpen.value = false;
  targetUserToDelete.value = null;
};

const confirmDelete = async () => {
  if (!targetUserToDelete.value) return;

  const deletedUsername = targetUserToDelete.value.username;
  isDeleting.value = true;

  try {
    await $fetch(`/user/${targetUserToDelete.value.id}`, {
      baseURL: config.public.apiBaseUrl,
      method: "DELETE",
      headers: { Authorization: `Bearer ${tokenCookie.value}` },
    });

    toast?.success("User Berhasil Dihapus", {
      description: `Pengguna "${deletedUsername}" telah dihapus permanen dari sistem.`,
    });

    closeDeleteModal();
    await fetchUsers();
  } catch (err: any) {
    console.error("Gagal menghapus user:", err);
    toast?.error("Gagal Menghapus User", {
      description: err.data?.message || "User tidak dapat dihapus. Silakan periksa kembali otoritas akun Anda.",
    });
  } finally {
    isDeleting.value = false;
  }
};

const getRoleVariant = (role: string) => {
  switch (role) {
    case "SUPER_ADMIN":
      return "violet";
    case "ADMIN":
      return "emerald";
    case "OPERATOR":
      return "brand-navy";
    case "PIC":
      return "brand-orange";
    case "UCI":
      return "brand-blue";
    default:
      return "slate";
  }
};

const roleLabels: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  OPERATOR: "Operator",
  PIC: "PIC",
  UCI: "UCI",
};

const getRoleLabel = (role: string) => roleLabels[role] || role || "";
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
