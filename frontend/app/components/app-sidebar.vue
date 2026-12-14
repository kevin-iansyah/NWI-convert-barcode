<template>
  <div v-if="open" class="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm lg:hidden" @click="$emit('close')" />

  <aside
    class="fixed inset-y-0 left-0 w-64 z-[99] flex flex-col bg-gradient-to-br from-brand-navy-900 to-brand-blue-900 border-r border-white/10 shadow-2xl transition-transform duration-300 ease-in-out"
    :class="[open ? 'translate-x-0' : '-translate-x-full', desktopOpen ? 'lg:translate-x-0' : 'lg:-translate-x-full']"
  >
    <div class="flex-1 overflow-y-auto custom-scrollbar">
      <div class="flex items-center gap-3 py-5 pl-3 pr-3 border-b border-white/10 sticky top-0 z-10 bg-brand-navy-700">
        <div class="w-10 h-10 rounded-2xl flex-shrink-0 bg-white p-1.5 flex items-center justify-center">
          <img src="/logo-uci-bulat-text.png" alt="Logo Label Barcode System" class="w-full h-full object-contain" />
        </div>
        <div class="flex-1 min-w-0">
          <h2 class="text-base font-bold tracking-tight text-white leading-tight">Label Barcode Roll</h2>
          <p class="text-[11px] text-white mt-0.5 tracking-wide font-medium">Sistem Cetak Label Produksi</p>
        </div>
        <button class="lg:hidden shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white hover:bg-white/10 hover:text-white transition-colors" @click="$emit('close')">
          <X class="w-3.5 h-3.5" />
        </button>
      </div>

      <nav class="space-y-6 p-3">
        <div v-for="(section, sIndex) in visibleMenu" :key="'section_' + sIndex">
          <div class="text-[10px] uppercase tracking-[0.2em] text-white/80 font-bold mb-2 pl-3">{{ section.section }}</div>

          <div class="space-y-1">
            <template v-for="(item, iIndex) in section.items" :key="'item_' + sIndex + '_' + iIndex">
              <!-- ITEM TIPE LINK yang belum tersedia (badge "Soon", tidak bisa diklik) -->
              <div v-if="item.type === 'link' && item.soon" class="flex items-center gap-2.5 rounded-xl pl-3 pr-3 py-2.5 text-xs font-medium text-white/60 cursor-not-allowed select-none" aria-disabled="true">
                <component :is="iconMap[item.icon]" class="w-3.5 h-3.5 shrink-0" />
                <span class="truncate">{{ item.name }}</span>
                <span class="ml-auto rounded-full bg-white/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white/90">Soon</span>
              </div>

              <!-- ITEM TIPE LINK (tanpa submenu) -->
              <NuxtLink
                v-else-if="item.type === 'link'"
                :to="item.path"
                class="flex items-center gap-2.5 rounded-xl pl-3 pr-3 py-2.5 text-xs font-medium transition-colors duration-200"
                :class="isActiveLink(item.path) ? 'bg-white text-brand-navy font-semibold' : 'text-white hover:bg-white/10 hover:text-white'"
                @click="$emit('close')"
              >
                <component :is="iconMap[item.icon]" class="w-3.5 h-3.5 shrink-0" />
                <span>{{ item.name }}</span>
              </NuxtLink>

              <!-- ITEM TIPE GROUP (accordion dengan children) -->
              <div v-else-if="item.type === 'group'">
                <button
                  type="button"
                  class="w-full flex items-center justify-between rounded-xl pl-3 pr-3 py-2.5 text-xs transition-colors duration-200"
                  :class="isGroupOpen(sIndex + '_' + iIndex, item) ? 'bg-white/15 text-white font-semibold' : 'text-white font-medium hover:bg-white/10 hover:text-white'"
                  @click="toggleGroup(sIndex + '_' + iIndex, item)"
                >
                  <div class="flex items-center gap-2.5">
                    <component :is="iconMap[item.icon]" class="w-3.5 h-3.5 shrink-0" />
                    <span>{{ item.name }}</span>
                  </div>
                  <ChevronDown class="w-3.5 h-3.5 transition-transform duration-300 shrink-0" :class="{ 'rotate-180': isGroupOpen(sIndex + '_' + iIndex, item) }" />
                </button>

                <div v-show="isGroupOpen(sIndex + '_' + iIndex, item)" class="relative pt-1 pb-1">
                  <!-- garis tipis vertikal di kiri, di luar area pill -->
                  <span class="absolute left-2 top-0 bottom-0 w-px bg-white/25"></span>

                  <div class="space-y-1">
                    <NuxtLink
                      v-for="(child, cIndex) in item.children"
                      :key="'child_' + cIndex"
                      :to="child.path"
                      class="ml-4 flex items-center gap-2.5 pl-4 pr-3 py-2.5 rounded-xl text-xs font-medium transition-colors duration-200"
                      :class="isActiveLink(child.path) ? 'bg-white text-brand-navy font-semibold' : 'text-white hover:text-white hover:bg-white/10'"
                      @click="$emit('close')"
                    >
                      <component :is="iconMap[child.icon]" class="w-3.5 h-3.5 shrink-0" />
                      <span class="truncate">{{ child.name }}</span>
                    </NuxtLink>
                  </div>
                </div>
              </div>
            </template>
          </div>
        </div>
      </nav>
    </div>

    <div class="p-3 border-t border-white/10 bg-black/5 shrink-0">
      <!-- Profile Button Toggle -->
      <button @click="isProfileMenuOpen = !isProfileMenuOpen" class="w-full flex items-center justify-between gap-2.5 pl-3 pr-3 py-2.5 rounded-xl hover:bg-white/10 transition-colors duration-200">
        <div v-if="activeUser" class="flex items-center gap-2.5 min-w-0">
          <div class="w-8 h-8 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center text-xs font-black text-white uppercase shrink-0">
            {{ activeUser.username?.substring(0, 2) || "US" }}
          </div>
          <div class="flex-1 min-w-0 text-left">
            <div class="text-xs font-bold text-white truncate capitalize leading-tight">
              {{ activeUser.username }}
            </div>
            <div class="text-[9px] font-bold text-white uppercase tracking-widest truncate mt-0.5">
              {{ activeUser.role?.replace("_", " ") }}
            </div>
          </div>
        </div>

        <ChevronDown :class="{ 'rotate-180': isProfileMenuOpen }" class="w-3.5 h-3.5 text-white transition-transform duration-300 shrink-0" />
      </button>

      <!-- Hidden Menu (Muncul Saat Diklik) -->
      <div v-show="isProfileMenuOpen" class="pt-2.5">
        <button
          @click="handleLogout"
          type="button"
          class="flex items-center justify-center gap-2 pl-3 pr-3 py-2.5 rounded-xl w-full text-center text-rose-100 bg-rose-500/10 hover:bg-rose-500 border border-rose-300/20 hover:border-rose-500 hover:text-white font-bold text-xs uppercase tracking-wider transition-colors duration-200"
        >
          <LogOut class="w-3.5 h-3.5" />
          <span>Keluar Sistem</span>
        </button>
      </div>

      <!-- Status Indicator -->
      <div class="flex items-center justify-center gap-1.5 text-[9px] font-bold text-white uppercase tracking-widest pt-4">
        <span class="w-1.5 h-1.5 rounded-full bg-white animate-pulse shadow-[0_0_6px_rgba(255,255,255,0.7)]"></span>
        System Connected • v1.0
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from "vue";
import { useRoute } from "vue-router";
import { X, Home, ChevronDown, LogOut, Users, Printer, ScanBarcode, Package, PackageCheck, History, ChartLine, Factory, ClipboardList, Truck, QrCode } from "@lucide/vue";
import { useRole } from "~/composable/useRole";

defineProps<{
  open: boolean;
  desktopOpen?: boolean;
}>();

defineEmits<{
  (e: "close"): void;
}>();

// ============================================
// KONFIGURASI MENU (edit di sini kalau mau nambah/ubah menu)
// Struktur: section (= modul pekerjaan) -> items -> (link biasa) atau (group + children)
// Urutan modul mengikuti alur kerja: Label -> Gudang -> (nanti) Packing/Pengiriman -> Laporan,
// lalu Alat Bantu dan Master Data. Menu dengan `soon: true` tampil dengan badge "Soon".
// Catatan: `path` pada MenuGroup cuma label/referensi, TIDAK dipakai lagi untuk
// menentukan grup mana yang aktif — itu dihitung otomatis dari path children-nya
// (lihat isGroupActive), supaya gak ada lagi typo/mismatch yang bikin grup gak kebuka.
// ============================================
interface MenuLink {
  type: "link";
  name: string;
  path: string;
  icon: string;
  roles?: string[];
  soon?: boolean; // true = menu belum tersedia: tampil dengan badge "Soon" dan tidak bisa diklik
}

interface MenuChild {
  name: string;
  path: string;
  icon: string;
  roles?: string[];
}

interface MenuGroup {
  type: "group";
  name: string;
  path: string;
  icon: string;
  roles?: string[];
  children: MenuChild[];
}

type MenuItem = MenuLink | MenuGroup;

interface MenuSection {
  section: string;
  items: MenuItem[];
}

// Kelompok role yang dipakai berulang (samakan dengan role pada controller backend modul terkait)
const ROLES_OPERATOR = ["SUPER_ADMIN", "ADMIN", "OPERATOR"]; // pekerjaan harian: cetak label, terima barang
const ROLES_ADMIN = ["SUPER_ADMIN", "ADMIN"];

const menuConfig: MenuSection[] = [
  {
    section: "Umum",
    items: [{ type: "link", name: "Dashboard", path: "/", icon: "Home", soon: true }],
  },
  {
    // Modul label: daftar item -> detail item -> buat stiker
    section: "Label",
    items: [
      { type: "link", name: "Cetak Label", path: "/label", icon: "Printer", roles: ROLES_OPERATOR },
      { type: "link", name: "Cari Lot", path: "/lot", icon: "ScanBarcode", roles: ROLES_OPERATOR, soon: true },
      { type: "link", name: "Riwayat Reprint & Void", path: "/riwayat", icon: "History", roles: ROLES_ADMIN, soon: true },
    ],
  },
  {
    // Modul gudang: roll yang sudah dibal dicatat masuk gudang; packing list menyusul
    section: "Gudang",
    items: [
      { type: "link", name: "Terima Barang", path: "/gudang/terima", icon: "PackageCheck", roles: ROLES_OPERATOR },
      { type: "link", name: "Riwayat Penerimaan", path: "/gudang", icon: "ClipboardList", roles: ROLES_OPERATOR },
      { type: "link", name: "Packing List", path: "/packing-list", icon: "Truck", roles: ROLES_OPERATOR, soon: true },
    ],
  },
  {
    section: "Laporan",
    items: [{ type: "link", name: "Laporan Produksi", path: "/laporan", icon: "ChartLine", roles: ROLES_ADMIN, soon: true }],
  },
  {
    section: "Alat Bantu",
    items: [{ type: "link", name: "Konversi Kode", path: "/konversi-kode", icon: "QrCode", roles: ["SUPER_ADMIN", "UCI"] }],
  },
  {
    section: "Master Data",
    items: [
      { type: "link", name: "Item", path: "/master/material-item", icon: "Package", roles: ROLES_ADMIN },
      { type: "link", name: "Mesin", path: "/master/mesin", icon: "Factory", roles: ROLES_ADMIN },
      { type: "link", name: "User", path: "/master/user", icon: "Users", roles: ["SUPER_ADMIN"] },
    ],
  },
];

// Mapping nama icon (string) -> komponen icon asli.
// Kalau nambah menu baru dengan icon lain, import icon-nya di atas lalu daftarkan di sini.
const iconMap: Record<string, any> = {
  Home,
  Printer,
  ScanBarcode,
  Package,
  PackageCheck,
  History,
  ChartLine,
  Users,
  Factory,
  ClipboardList,
  Truck,
  QrCode,
};

// ---- Filter menu per role ----
const { role } = useRole();
const canSee = (roles?: string[]) => !roles || roles.includes(role.value);

const visibleMenu = computed<MenuSection[]>(() =>
  menuConfig
    .map((section) => ({
      ...section,
      items: section.items
        .filter((item) => canSee(item.roles))
        .map((item): MenuItem => (item.type === "group" ? { ...item, children: item.children.filter((c) => canSee(c.roles)) } : item))
        .filter((item) => item.type !== "group" || item.children.length > 0),
    }))
    .filter((section) => section.items.length > 0),
);

const userCookie = useCookie("qc_checksheet_user");
const route = useRoute();

const openGroups = reactive<Record<string, boolean>>({});
const isProfileMenuOpen = ref(false);

const activeUser = computed(() => {
  try {
    if (!userCookie.value) return null;
    return typeof userCookie.value === "string" ? JSON.parse(userCookie.value) : userCookie.value;
  } catch (e) {
    return null;
  }
});

// ---- Deteksi menu/grup aktif — reaktif ke `route`, bukan cuma dihitung sekali di awal ----

/**
 * Cocokkan path menu dengan path rute aktif, dengan batas segmen yang benar:
 * - "/" cuma aktif kalau rute PERSIS "/"
 * - selain itu, aktif kalau rute sama persis, ATAU rute adalah anak turunannya
 *   (mis. target "/label" tetap aktif di "/label/3")
 */
function isPathActive(currentPath: string, targetPath: string): boolean {
  if (!targetPath) return false;
  if (targetPath === "/") return currentPath === "/";
  return currentPath === targetPath || currentPath.startsWith(targetPath + "/");
}

// Semua path yang bisa diklik (link biasa + seluruh children grup), dipakai buat
// nentuin match PALING SPESIFIK.
const allClickablePaths = computed<string[]>(() => {
  const paths: string[] = [];
  for (const section of visibleMenu.value) {
    for (const item of section.items) {
      if (item.type === "link") {
        if (!item.soon) paths.push(item.path);
      } else paths.push(...item.children.map((c) => c.path));
    }
  }
  return paths;
});

const activePath = computed<string | null>(() => {
  let best: string | null = null;
  for (const p of allClickablePaths.value) {
    if (isPathActive(route.path, p) && (!best || p.length > best.length)) {
      best = p;
    }
  }
  return best;
});

function isActiveLink(path: string): boolean {
  return activePath.value === path;
}

/** Grup dianggap aktif kalau salah satu child-nya adalah match paling spesifik untuk rute sekarang. */
function isGroupActive(item: MenuItem): boolean {
  if (item.type !== "group") return false;
  return item.children.some((c) => isActiveLink(c.path));
}

/**
 * Status buka/tutup grup:
 * - kalau user belum pernah klik toggle grup ini, ikuti status aktif (auto-buka saat berada
 *   di dalam grup itu, termasuk pas navigasi client-side ke halaman lain di dalamnya)
 * - kalau user sudah pernah klik toggle, pakai preferensi manual itu
 */
function isGroupOpen(key: string, item: MenuItem): boolean {
  if (key in openGroups) return openGroups[key]!;
  return isGroupActive(item);
}

function toggleGroup(key: string, item: MenuItem) {
  openGroups[key] = !isGroupOpen(key, item);
}

const handleLogout = () => {
  const tokenCookie = useCookie("qc_checksheet_token");
  tokenCookie.value = null;
  userCookie.value = null;
  navigateTo("/login");
};
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 5px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.2);
  border-radius: 10px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.35);
}
</style>