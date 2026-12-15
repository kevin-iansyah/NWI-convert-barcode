<template>
  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
    <form-group label="Invoice Number">
      <ui-input :model-value="modelValue.invoiceNo" :disabled="disabled" maxlength="100" placeholder="Contoh: UCNWI/26/12/144" @update:model-value="set('invoiceNo', $event)" />
    </form-group>
    <form-group label="PO No">
      <ui-input :model-value="modelValue.poNo" :disabled="disabled" maxlength="100" placeholder="Contoh: UCKN26 Nov-3-Dec" @update:model-value="set('poNo', $event)" />
    </form-group>
    <form-group label="Nama Produk (di dokumen)">
      <ui-input :model-value="modelValue.productName" :disabled="disabled" maxlength="150" placeholder="Contoh: FF5J-36 (390)" @update:model-value="set('productName', $event)" />
    </form-group>
    <form-group label="Container Number">
      <ui-input :model-value="modelValue.containerNo" :disabled="disabled" maxlength="50" placeholder="Contoh: SKHU 6469128" @update:model-value="set('containerNo', $event)" />
    </form-group>
    <form-group label="Tanggal Kirim">
      <input type="date" :value="modelValue.deliveryDate" :disabled="disabled" class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 disabled:opacity-60" @input="set('deliveryDate', ($event.target as HTMLInputElement).value)" />
    </form-group>
    <form-group label="Nomor Bal Pertama">
      <ui-input :model-value="modelValue.startNo" :disabled="disabled" type="number" min="1" placeholder="Contoh: 201" @update:model-value="set('startNo', $event)" />
      <p class="mt-1.5 text-[11px] text-slate-400 font-semibold">Nomor bal pertama di dokumen (mis. 201); bal berikutnya menyambung.</p>
    </form-group>
    <form-group label="Penandatangan (kiri)">
      <ui-input :model-value="modelValue.signerLeft" :disabled="disabled" maxlength="50" placeholder="Contoh: HERU" @update:model-value="set('signerLeft', $event)" />
    </form-group>
    <form-group label="Penandatangan (kanan)">
      <ui-input :model-value="modelValue.signerRight" :disabled="disabled" maxlength="50" placeholder="Contoh: AUREL" @update:model-value="set('signerRight', $event)" />
    </form-group>
    <form-group label="Catatan" class="md:col-span-2">
      <ui-input :model-value="modelValue.note" :disabled="disabled" maxlength="255" placeholder="Opsional" @update:model-value="set('note', $event)" />
    </form-group>
  </div>
</template>

<script setup lang="ts">
import type { PackingHeaderForm } from "~/types/packingTypes";

/** Form header packing list; dipakai halaman buat dan halaman detail. Gunakan v-model dengan objek PackingHeaderForm. */
const props = defineProps<{
  modelValue: PackingHeaderForm;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: PackingHeaderForm): void;
}>();

/** Ubah satu field; nilai angka dari input dibiarkan apa adanya (dirapikan saat dikirim). */
const set = <K extends keyof PackingHeaderForm>(key: K, value: unknown) => {
  emit("update:modelValue", { ...props.modelValue, [key]: value ?? "" });
};
</script>
