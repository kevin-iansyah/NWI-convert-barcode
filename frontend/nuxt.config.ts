import { defineNuxtConfig } from "nuxt/config";

export default defineNuxtConfig({
  compatibilityDate: "2024-04-03",
  devtools: { enabled: true },

  css: ["~/assets/css/main.css"],

  app: {
    baseURL: "/nwi-convert-barcode/",
    head: {
      title: "Label Barcode Roll",
      titleTemplate: "%s | Label Barcode Roll",
      link: [
        {
          rel: "icon",
          type: "image/png",
          href: "/nwi-convert-barcode/logo-uci-only.png",
        },
      ],
    },
  },

  modules: ["@nuxtjs/tailwindcss", "@pinia/nuxt"],

  runtimeConfig: {
    public: {
      // Otomatis overridden jika ada NUXT_PUBLIC_API_BASE_URL di .env
      apiBaseUrl: import.meta.dev ? "http://localhost:8080/api" : "/nwi-convert-barcode/api",
    },
  },

  devServer: {
    host: "0.0.0.0",
    port: 3000,
  },
});
