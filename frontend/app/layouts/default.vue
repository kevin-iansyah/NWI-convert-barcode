<template>
  <div class="min-h-screen flex antialiased bg-gradient-to-br from-[#F8FBFA] via-[#F4F8F7] to-[#EEF5F3]">
    <!-- Sidebar -->
    <app-sidebar :open="mobileSidebarOpen" :desktop-open="desktopSidebarOpen" @close="mobileSidebarOpen = false" />

    <!-- Area Konten -->
    <div class="flex-1 flex flex-col min-h-screen min-w-0 transition-[padding] duration-300 ease-in-out" :class="desktopSidebarOpen ? 'lg:pl-64' : 'lg:pl-0'">
      <header class="sticky top-0 z-[25] h-20 px-4 py-5 md:px-6 flex items-center justify-between bg-white/65 backdrop-blur-xl border-b border-white/50 shadow-sm">
        <div class="flex items-center gap-4">
          <!-- Tombol Buka/Tutup Sidebar -->
          <button @click="toggleSidebar" type="button" class="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center text-slate-500 border border-slate-200/70 bg-white/70 hover:bg-brand-skyblue/25 hover:text-brand-navy hover:border-brand-blue/30 transition-all" aria-label="Toggle sidebar">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <div class="hidden md:block">
            <div class="text-[15px] font-bold text-slate-700">Label Barcode Roll System</div>
            <div class="text-xs text-slate-400 mt-0.5">Sistem Cetak Label Barcode Produksi</div>
          </div>
        </div>

        <div>
          <div class="px-4 py-2 rounded-full bg-gradient-to-r from-brand-orange to-amber-400 text-white text-xs font-bold shadow-lg shadow-brand-red/30 flex items-center gap-2">Unicharm Nonwoven</div>
        </div>
      </header>

      <main class="flex-1 px-4 pt-6 pb-4 md:px-6 md:pt-10 md:pb-8 bg-transparent min-w-0">
        <slot />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useHead } from "#imports";

useHead({
  link: [
    {
      rel: "stylesheet",
      href: "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css",
      crossorigin: "anonymous",
    },
  ],
});

const DESKTOP_BREAKPOINT = 1024;

// Preferensi desktop, disimpan di COOKIE (bukan localStorage) supaya bisa dibaca
// pas SSR juga -> HTML pertama yang dikirim server udah langsung benar, gak ada "kedip".
const desktopSidebarOpen = useCookie<boolean>("sidebar-open", {
  default: () => true,
  maxAge: 60 * 60 * 24 * 365,
});

// Drawer mobile: murni sementara, selalu mulai false di server & client -> otomatis konsisten.
const mobileSidebarOpen = ref(false);

const toggleSidebar = () => {
  if (import.meta.client && window.innerWidth >= DESKTOP_BREAKPOINT) {
    desktopSidebarOpen.value = !desktopSidebarOpen.value;
  } else {
    mobileSidebarOpen.value = !mobileSidebarOpen.value;
  }
};
</script>
