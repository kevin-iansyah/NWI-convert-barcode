/** 3 digit terakhir Lot No. (slitter + width), mis. "216112-22010-102" -> "102". */
export const suffixOf = (lotNo: string) => lotNo.slice(lotNo.lastIndexOf("-") + 1);

/** Lot No. tanpa 3 digit terakhir = penanda satu winder roll, mis. "216112-22010". */
export const winderKeyOf = (lotNo: string) => {
  const i = lotNo.lastIndexOf("-");
  return i > 0 ? lotNo.slice(0, i) : lotNo;
};

export interface WinderGroup {
  key: string;
  rolls: { lotNo: string; suffix: string }[];
}

/**
 * Kelompokkan Lot No. per winder roll (urutan kemunculan dipertahankan), meniru catatan manual:
 * prefix ditulis sekali, lalu angka belakangnya. Satu bal boleh berisi beberapa winder.
 */
export function groupByWinder(lotNos: string[]): WinderGroup[] {
  const groups: WinderGroup[] = [];
  for (const lotNo of lotNos) {
    const key = winderKeyOf(lotNo);
    let group = groups.find((g) => g.key === key);
    if (!group) {
      group = { key, rolls: [] };
      groups.push(group);
    }
    group.rolls.push({ lotNo, suffix: suffixOf(lotNo) });
  }
  return groups;
}
