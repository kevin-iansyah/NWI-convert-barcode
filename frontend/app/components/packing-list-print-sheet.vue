<template>
  <Teleport to="body">
    <div id="packing-print-root">
      <!-- Aturan cetak: tampilkan HANYA area ini -->
      <component :is="'style'" v-html="css" />

      <div class="pl-page">
        <h1 class="pl-title">PACKING LIST ({{ titleName }})</h1>

        <div class="pl-top">
          <table class="pl-info">
            <tbody>
              <tr><td>Invoice Number</td><td>: {{ list.invoiceNo ?? "" }}</td></tr>
              <tr><td>PO NO</td><td>: {{ list.poNo ?? "" }}</td></tr>
              <tr><td>Product Name</td><td>: {{ list.productName }}</td></tr>
              <tr><td>Delivery Date</td><td>: {{ deliveryText }}</td></tr>
              <tr><td>Container Number</td><td>: {{ list.containerNo ?? "" }}</td></tr>
            </tbody>
          </table>

          <!-- Kotak tanda tangan: nama saja, tanda tangan tetap di kertas -->
          <table class="pl-sign">
            <thead>
              <tr>
                <th>{{ list.signerLeft ?? "" }}</th>
                <th>{{ list.signerRight ?? "" }}</th>
              </tr>
            </thead>
            <tbody>
              <tr><td></td><td></td></tr>
            </tbody>
          </table>
        </div>

        <table class="pl-table">
          <thead>
            <tr>
              <th class="w-no">No</th>
              <th>Product date</th>
              <th>Nomor Lot</th>
              <th class="w-num">Hole</th>
              <th class="w-num">Joint</th>
            </tr>
          </thead>
          <!-- Satu tbody per bal agar bal tidak terpotong di tengah halaman -->
          <tbody v-for="b in list.bales" :key="b.id">
            <template v-for="(r, i) in b.rolls" :key="r.lotNo">
              <tr>
                <td v-if="i === 0" :rowspan="b.rolls.length" class="c">{{ b.docNo }}</td>
                <td class="c">{{ winderKeyOf(r.lotNo) }}</td>
                <td class="c">{{ suffixOf(r.lotNo) }}</td>
                <td class="c">{{ r.hole ?? "-" }}</td>
                <td class="c">{{ r.addition ?? "-" }}</td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { suffixOf, winderKeyOf } from "~/composable/useWinderGroups";
import type { PackingListDetail } from "~/types/packingTypes";

/**
 * Lembar cetak packing list, tersembunyi di layar. Saat window.print() dipanggil, semua elemen lain
 * disembunyikan. Formatnya mengikuti formulir pelanggan: header, kotak nama penandatangan, lalu tabel
 * No (digabung per bal), Product date (prefix winder), Nomor Lot (3 digit belakang), Hole, Joint.
 */
const props = defineProps<{ list: PackingListDetail }>();

/** Judul memakai nama produk tanpa keterangan di dalam kurung, mis. "FF5J-36 (390)" -> "FF5J-36". */
const titleName = computed(() => props.list.productName.split(" (")[0]);

const deliveryText = computed(() => (props.list.deliveryDate ? new Date(`${props.list.deliveryDate}T00:00:00`).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }) : ""));

const css = `
#packing-print-root { display: none; }
@media print {
  html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
  body > *:not(#packing-print-root) { display: none !important; }
  #packing-print-root { display: block !important; }
  @page { size: A4 portrait; margin: 12mm; }
  .pl-page { font-family: Arial, Helvetica, sans-serif; font-size: 10.5pt; color: #000; }
  .pl-title { text-align: center; font-size: 14pt; font-weight: 700; margin: 0 0 8mm; }
  .pl-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 8mm; margin-bottom: 6mm; }
  .pl-info { border-collapse: collapse; }
  .pl-info td { padding: 0.6mm 2mm 0.6mm 0; vertical-align: top; }
  .pl-info td:first-child { white-space: nowrap; }
  .pl-sign { border-collapse: collapse; width: 70mm; }
  .pl-sign th, .pl-sign td { border: 0.4mm solid #000; width: 50%; text-align: center; }
  .pl-sign th { padding: 1mm 0; font-weight: 700; }
  .pl-sign td { height: 22mm; }
  .pl-table { width: 100%; border-collapse: collapse; }
  .pl-table th, .pl-table td { border: 0.35mm solid #000; padding: 0.7mm 1.5mm; }
  .pl-table th { font-weight: 700; text-align: center; }
  .pl-table .c { text-align: center; }
  .pl-table .w-no { width: 14mm; }
  .pl-table .w-num { width: 20mm; }
  .pl-table thead { display: table-header-group; }
  .pl-table tbody { break-inside: avoid; page-break-inside: avoid; }
}`;
</script>
