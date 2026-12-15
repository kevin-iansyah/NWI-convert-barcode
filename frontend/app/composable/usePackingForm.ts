import type { PackingHeaderForm, PackingListDetail } from "~/types/packingTypes";

export const emptyHeaderForm = (): PackingHeaderForm => ({
  productName: "",
  invoiceNo: "",
  poNo: "",
  containerNo: "",
  deliveryDate: "",
  startNo: 1,
  signerLeft: "",
  signerRight: "",
  note: "",
});

/** Isian form dari data packing list yang tersimpan. */
export const headerFromDetail = (d: PackingListDetail): PackingHeaderForm => ({
  productName: d.productName,
  invoiceNo: d.invoiceNo ?? "",
  poNo: d.poNo ?? "",
  containerNo: d.containerNo ?? "",
  deliveryDate: d.deliveryDate ?? "",
  startNo: d.startNo,
  signerLeft: d.signerLeft ?? "",
  signerRight: d.signerRight ?? "",
  note: d.note ?? "",
});

/** Pesan kesalahan isian header, atau "" bila valid. */
export const validateHeader = (f: PackingHeaderForm): string => {
  const start = Number(f.startNo);
  if (!Number.isInteger(start) || start < 1) return "Nomor awal bal harus bilangan bulat minimal 1.";
  if (!f.productName.trim()) return "Nama produk tidak boleh kosong.";
  return "";
};

/** Payload API dari isian form: teks kosong mengosongkan field, tanggal kosong menjadi null. */
export const headerPayload = (f: PackingHeaderForm) => ({
  productName: f.productName.trim(),
  invoiceNo: f.invoiceNo.trim(),
  poNo: f.poNo.trim(),
  containerNo: f.containerNo.trim(),
  deliveryDate: f.deliveryDate || null,
  startNo: Number(f.startNo) || 1,
  signerLeft: f.signerLeft.trim(),
  signerRight: f.signerRight.trim(),
  note: f.note.trim(),
});
