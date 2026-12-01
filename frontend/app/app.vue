<template>
  <div>
    <ClientOnly>
      <Toaster
        position="top-right"
        :toastOptions="{
          classes: {
            toast: '!rounded-2xl !shadow-lg border p-4 transition-all duration-300',

            // Warna dasar default
            title: 'font-black text-xs tracking-tight text-slate-800',
            description: 'text-xs !font-semibold mt-1 leading-relaxed text-slate-500',

            // 🟢 SUCCESS: BG Emerald -> Teks & Icon Putih
            success: '!bg-emerald-500 !border-emerald-500 !shadow-emerald-200/60 [&_[data-title]]:!text-white [&_[data-description]]:!text-white/90 [&_[data-icon]]:!text-white [&_svg]:!text-white',

            // 🔴 ERROR: BG Rose -> Teks & Icon Putih
            error: '!bg-rose-500 !border-rose-600 !shadow-rose-200/60 [&_[data-title]]:!text-white [&_[data-description]]:!text-white/90 [&_[data-icon]]:!text-white [&_svg]:!text-white',

            // 🟡 WARNING: BG Amber -> Teks & Icon Putih
            warning: '!bg-amber-400 !border-amber-400 !shadow-amber-200/60 [&_[data-title]]:!text-white [&_[data-description]]:!text-white/90 [&_[data-icon]]:!text-white [&_svg]:!text-white',

            // 🔵 INFO: BG White Glass -> Teks Gelap & Icon Teal
            info: '!bg-white/95 !border-slate-200/80 backdrop-blur-xl !shadow-slate-200/80 [&_[data-title]]:!text-slate-800 [&_[data-description]]:!text-slate-600 [&_[data-icon]]:!text-teal-600 [&_svg]:!text-teal-600',
          },
        }"
      />
    </ClientOnly>

    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </div>
</template>

<script setup lang="ts">
import { Toaster } from "vue-sonner";
import "vue-sonner/style.css";

useHead({
  htmlAttrs: {
    lang: "id",
  },
});
</script>
