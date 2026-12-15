<template>
  <div class="max-w-4xl mx-auto space-y-6 md:space-y-8 px-2 md:px-0">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative z-20">
      <page-header title="Buat Packing List" subtitle="Isi header dokumen, lalu tambahkan bal dari gudang" />
      <ui-button variant="slate" tone="solid" :icon="ArrowLeft" @click="navigateTo('/packing-list')">Daftar Packing List</ui-button>
    </div>

    <div class="bg-white backdrop-blur-xl rounded-2xl border border-white/60 shadow-sm p-4 md:p-6 space-y-5">
      <loading-panel-table v-if="materialsLoading" message="Memuat daftar material..." />

      <template v-else>
        <div>
          <ui-label>Produk (Material)</ui-label>
          <ui-select v-model="materialKey" :options="materialOptions" />
          <p class="mt-1.5 text-[11px] text-slate-400 font-semibold">Satu packing list hanya untuk satu produk. Material tidak bisa diganti setelah dibuat.</p>
        </div>

        <packing-header-form v-model="form" />

        <div class="flex justify-end pt-2">
          <ui-button variant="blue" :icon="ClipboardList" :class="!canCreate ? 'opacity-60 pointer-events-none' : ''" :disabled="!canCreate" @click="create">
            {{ creating ? "Membuat..." : "Buat Packing List" }}
          </ui-button>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { toast } from "vue-sonner";
import { ArrowLeft, ClipboardList } from "@lucide/vue";
import { useApi } from "~/composable/useApi";
import { errorMessage } from "~/composable/useErrorMessage";
import { emptyHeaderForm, headerPayload, validateHeader } from "~/composable/usePackingForm";
import type { MaterialItemRow } from "~/types/labelTypes";
import type { PackingHeaderForm } from "~/types/packingTypes";

useHead({ title: "Buat Packing List" });

const api = useApi();

const materials = ref<MaterialItemRow[]>([]);
const materialsLoading = ref(false);
const materialKey = ref("");
const form = ref<PackingHeaderForm>(emptyHeaderForm());
const creating = ref(false);

const material = computed(() => materials.value.find((m) => String(m.id) === materialKey.value) ?? null);
const materialOptions = computed(() => [{ label: "Pilih material...", value: "" }, ...materials.value.map((m) => ({ label: `${m.materialCode} - ${m.productName}`, value: String(m.id) }))]);

// Isian awal nama produk dari master; tetap bisa diubah manual (nama di dokumen boleh berbeda dengan label)
watch(materialKey, () => {
  form.value = { ...form.value, productName: material.value?.productName ?? "" };
});

const canCreate = computed(() => !!material.value && !creating.value);

const create = async () => {
  if (!material.value || creating.value) return;
  const invalid = validateHeader(form.value);
  if (invalid) {
    toast?.error("Isian Belum Valid", { description: invalid });
    return;
  }

  creating.value = true;
  try {
    const res = await api<{ id: number; listNo: string | null }>("/packing/lists", {
      method: "POST",
      body: { materialItemId: material.value.id, ...headerPayload(form.value) },
    });
    toast?.success("Packing List Dibuat", { description: `${res.listNo ?? "Packing list"} siap diisi bal.` });
    await navigateTo(`/packing-list/${res.id}`);
  } catch (err: any) {
    console.error("Gagal membuat packing list:", err);
    toast?.error("Gagal Membuat Packing List", { description: errorMessage(err, "Terjadi kesalahan saat membuat packing list.") });
  } finally {
    creating.value = false;
  }
};

onMounted(async () => {
  materialsLoading.value = true;
  try {
    materials.value = await api<MaterialItemRow[]>("/material-item", { query: { isActive: "true" } });
  } catch (err: any) {
    console.error("Gagal memuat material item:", err);
    toast?.error("Gagal Memuat Data", { description: errorMessage(err, "Terjadi kesalahan saat mengambil daftar material item.") });
  } finally {
    materialsLoading.value = false;
  }
});
</script>
