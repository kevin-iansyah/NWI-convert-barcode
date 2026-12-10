<template>
  <div :class="containerClass" role="alert">
    <!-- Icon -->
    <component :is="icon" v-if="icon" class="w-4 h-4 shrink-0" :class="iconClass" />

    <!-- Content -->
    <div class="min-w-0 flex-1 space-y-1">
      <p v-if="title || $slots.title" class="font-bold text-xs leading-snug" :class="titleClass">
        <slot name="title">{{ title }}</slot>
      </p>

      <p v-if="description || $slots.description" class="font-medium text-xs leading-relaxed" :class="descriptionClass">
        <slot name="description">{{ description }}</slot>
      </p>

      <!-- Slot bebas: bullet list, tombol aksi, dsb -->
      <div v-if="$slots.default" class="pt-1" :class="descriptionClass">
        <slot />
      </div>
    </div>

    <!-- Tombol Dismiss (opsional) -->
    <button v-if="dismissible" type="button" @click="$emit('dismiss')" class="shrink-0 rounded-lg p-1 -m-1 opacity-70 hover:opacity-100 transition-opacity" :class="iconClass" aria-label="Tutup alert">
      <X class="w-4 h-4" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, type Component } from "vue";
import { X } from "@lucide/vue";

const props = withDefaults(
  defineProps<{
    variant?: "rose" | "amber" | "blue" | "emerald" | "violet" | "cyan" | "teal" | "indigo" | "slate" | "brand-red" | "brand-orange" | "brand-yellow" | "brand-navy" | "brand-blue" | "brand-indigo" | "brand-skyblue";
    tone?: "solid" | "soft";
    title?: string;
    description?: string;
    icon?: Component;
    dismissible?: boolean;
    class?: string;
  }>(),
  {
    variant: "slate",
    tone: "solid",
    title: undefined,
    description: undefined,
    icon: undefined,
    dismissible: false,
  },
);

defineEmits<{ dismiss: [] }>();

/* ==========================================================================
 * STYLE PER VARIANT — konsisten dengan palet ui-badge
 * "solid": background gradient warna penuh, semua teks/ikon putih.
 * "soft": background tint terang, teks/ikon ikut warna variant (bukan hitam
 * polos) — sama seperti soft badge, supaya identitas warnanya tetap kebaca.
 * ========================================================================== */
const solidContainerMap: Record<string, string> = {
  rose: "bg-gradient-to-br from-rose-600 to-rose-700",
  amber: "bg-gradient-to-br from-amber-500 to-amber-600",
  blue: "bg-gradient-to-br from-blue-600 to-blue-700",
  emerald: "bg-gradient-to-br from-emerald-600 to-emerald-700",
  violet: "bg-gradient-to-br from-violet-500 to-violet-600",
  cyan: "bg-gradient-to-br from-cyan-500 to-cyan-600",
  teal: "bg-gradient-to-br from-teal-500 to-teal-600",
  indigo: "bg-gradient-to-br from-indigo-600 to-indigo-700",
  slate: "bg-gradient-to-br from-slate-400 to-slate-500",
  // Brand palette
  "brand-red": "bg-gradient-to-br from-brand-red-600 to-brand-red-700",
  "brand-orange": "bg-gradient-to-br from-brand-orange-600 to-brand-orange-700",
  "brand-yellow": "bg-gradient-to-br from-brand-yellow-600 to-brand-yellow-700",
  "brand-navy": "bg-gradient-to-br from-brand-navy-600 to-brand-navy-700",
  "brand-blue": "bg-gradient-to-br from-brand-blue-600 to-brand-blue-700",
  "brand-indigo": "bg-gradient-to-br from-brand-indigo-600 to-brand-indigo-700",
  "brand-skyblue": "bg-gradient-to-br from-brand-skyblue-600 to-brand-skyblue-700",
};

const softContainerMap: Record<string, string> = {
  rose: "bg-rose-50 border border-rose-200",
  amber: "bg-amber-50 border border-amber-200",
  blue: "bg-blue-50 border border-blue-200",
  emerald: "bg-emerald-50 border border-emerald-200",
  violet: "bg-violet-50 border border-violet-200",
  cyan: "bg-cyan-50 border border-cyan-200",
  teal: "bg-teal-50 border border-teal-200",
  indigo: "bg-indigo-50 border border-indigo-200",
  slate: "bg-slate-100 border border-slate-200",
  // Brand palette
  "brand-red": "bg-brand-red-50 border border-brand-red-200",
  "brand-orange": "bg-brand-orange-50 border border-brand-orange-200",
  "brand-yellow": "bg-brand-yellow-50 border border-brand-yellow-200",
  "brand-navy": "bg-brand-navy-50 border border-brand-navy-200",
  "brand-blue": "bg-brand-blue-50 border border-brand-blue-200",
  "brand-indigo": "bg-brand-indigo-50 border border-brand-indigo-200",
  "brand-skyblue": "bg-brand-skyblue-100 border border-brand-skyblue-300",
};

const softTextMap: Record<string, string> = {
  rose: "text-rose-700",
  amber: "text-amber-700",
  blue: "text-blue-700",
  emerald: "text-emerald-700",
  violet: "text-violet-700",
  cyan: "text-cyan-700",
  teal: "text-teal-700",
  indigo: "text-indigo-700",
  slate: "text-slate-600",
  // Brand palette
  "brand-red": "text-brand-red-700",
  "brand-orange": "text-brand-orange-700",
  "brand-yellow": "text-brand-yellow-800",
  "brand-navy": "text-brand-navy-700",
  "brand-blue": "text-brand-blue-700",
  "brand-indigo": "text-brand-indigo-700",
  "brand-skyblue": "text-brand-skyblue-800",
};

const containerClass = computed(() => cn("relative flex gap-3 rounded-2xl p-4", props.tone === "soft" ? softContainerMap[props.variant] : "shadow-sm " + solidContainerMap[props.variant], props.class));

const iconClass = computed(() => (props.tone === "soft" ? softTextMap[props.variant] : "text-white"));
const titleClass = computed(() => (props.tone === "soft" ? softTextMap[props.variant] : "text-white"));
const descriptionClass = computed(() => (props.tone === "soft" ? softTextMap[props.variant] : "text-white/80"));
</script>
