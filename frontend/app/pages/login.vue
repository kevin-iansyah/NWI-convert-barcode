<template>
  <div class="min-h-screen flex items-center justify-center bg-slate-50 relative overflow-hidden px-4 selection:bg-brand-navy/15 selection:text-brand-navy">
    <div class="max-w-[400px] w-full relative z-10 bg-white/80 backdrop-blur-xl p-4 md:p-6 rounded-3xl border border-white shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
      <div class="flex flex-col items-center gap-4 text-center mb-8">
        <div class="w-14 h-14 rounded-2xl flex-shrink-0 bg-white border border-slate-200 p-2 flex items-center justify-center shadow-sm">
          <img src="/logo-uci-bulat-text.png" alt="Logo Label Barcode System" class="w-full h-full object-contain" />
        </div>

        <div>
          <h2 class="text-2xl font-black tracking-tight text-slate-800">Label Barcode Roll</h2>
          <p class="text-xs text-slate-500 mt-1 tracking-widest font-bold uppercase">Sistem Cetak Label Produksi</p>
        </div>
      </div>

      <form @submit.prevent="handleLogin" class="space-y-5">
        <form-group label="Username" label-class="text-[10px] font-black text-slate-400 tracking-widest pl-1">
          <ui-input v-model="form.username" type="text" :icon="User" variant="brand-navy" highlight required placeholder="Masukkan username..." />
        </form-group>

        <form-group label="Password" label-class="text-[10px] font-black text-slate-400 tracking-widest pl-1">
          <ui-input v-model="form.password" type="password" :icon="Lock" variant="brand-navy" highlight password-toggle required placeholder="••••••••" />
        </form-group>

        <Transition name="fade">
          <ui-alert v-if="errorMessage" variant="brand-red" tone="solid" :icon="TriangleAlert" title="Terjadi Kesalahan" :description="errorMessage" />
        </Transition>

        <div class="pt-2">
          <button
            type="submit"
            :disabled="loading"
            class="w-full py-3.5 rounded-2xl bg-brand-navy text-white font-bold shadow-lg shadow-brand-navy-200 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 text-xs uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none"
          >
            <Loader2 v-if="loading" class="w-4 h-4 animate-spin shrink-0" />
            <span>{{ loading ? "Memeriksa Kredensial..." : "Masuk ke Sistem" }}</span>
          </button>
        </div>
      </form>

      <div class="mt-8 text-center">
        <p class="text-[10px] font-bold text-slate-400 tracking-wider">&copy; {{ new Date().getFullYear() }} Label Barcode System &bull; Version 1.0</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { User, Lock, TriangleAlert, Loader2 } from "@lucide/vue";

definePageMeta({ layout: false });

const config = useRuntimeConfig();
const loading = ref(false);
const errorMessage = ref("");

const form = ref({ username: "", password: "" });
const tokenCookie = useCookie("qc_checksheet_token", { maxAge: 60 * 60 * 8 });
const userCookie = useCookie<any>("qc_checksheet_user", { maxAge: 60 * 60 * 8 });

const handleLogin = async () => {
  loading.value = true;
  errorMessage.value = "";

  try {
    const res: any = await $fetch("/auth/login", {
      baseURL: config.public.apiBaseUrl,
      method: "POST",
      body: form.value,
    });

    tokenCookie.value = res.accessToken;
    userCookie.value = res.user;

    await navigateTo("/");
  } catch (err: any) {
    errorMessage.value = err.data?.message || "Gagal terhubung ke server. Periksa koneksi jaringan Anda.";
  } finally {
    loading.value = false;
  }
};
</script>
