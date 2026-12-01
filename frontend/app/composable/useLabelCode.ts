import bwipjs from "bwip-js";
import type { LabelCodeKind } from "./labelTypes";

/** Isi barcode/QR: "<Material Code><spasi><Lot No.>". Satu scan terbaca dua nomor. */
export const buildCodeText = (materialCode: string, lotNo: string) => `${materialCode} ${lotNo}`;

/**
 * Gambar Code 128 atau QR sebagai string SVG (vektor, tetap tajam di semua ukuran cetak).
 * SVG dibuat memenuhi kotak induknya: barcode meregang ke bawah-atas saja,
 * QR tetap persegi di tengah. Mengembalikan "" bila gagal.
 */
export function renderCodeSvg(kind: LabelCodeKind, text: string): string {
  try {
    const svg =
      kind === "QR"
        ? bwipjs.toSVG({ bcid: "qrcode", text, scale: 3, eclevel: "M", includetext: false, paddingwidth: 0, paddingheight: 0 })
        : bwipjs.toSVG({ bcid: "code128", text, scale: 2, height: 12, includetext: false, paddingwidth: 0, paddingheight: 0 });
    const ratio = kind === "QR" ? "xMidYMid meet" : "none";
    return svg.replace("<svg ", `<svg width="100%" height="100%" preserveAspectRatio="${ratio}" `);
  } catch (err) {
    console.error("Gagal membuat kode label:", err);
    return "";
  }
}
