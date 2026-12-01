import { reactive } from "vue";

export type ConfirmVariant = "brand-red" | "brand-orange" | "blue";

export interface ConfirmOptions {
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmVariant;
}

const DEFAULTS = {
  title: "Konfirmasi",
  description: "",
  confirmLabel: "Ya",
  cancelLabel: "Batal",
  variant: "blue" as ConfirmVariant,
};

/**
 * Pengganti window.confirm berbasis promise untuk komponen <confirm-dialog>.
 *
 *   const { dialog, ask, accept, cancel } = useConfirmDialog();
 *   if (!(await ask({ title: "Hapus?", description: "Data hilang permanen.", variant: "brand-red" }))) return;
 *
 *   <confirm-dialog v-bind="dialog" @confirm="accept" @cancel="cancel" />
 */
export function useConfirmDialog() {
  const dialog = reactive({ modelValue: false, ...DEFAULTS });
  let resolver: ((value: boolean) => void) | null = null;

  function settle(value: boolean) {
    dialog.modelValue = false;
    const r = resolver;
    resolver = null;
    r?.(value);
  }

  function ask(options: ConfirmOptions = {}): Promise<boolean> {
    resolver?.(false); // kalau masih ada dialog yang menggantung, anggap dibatalkan
    Object.assign(dialog, DEFAULTS, options);
    dialog.modelValue = true;
    return new Promise<boolean>((resolve) => {
      resolver = resolve;
    });
  }

  return { dialog, ask, accept: () => settle(true), cancel: () => settle(false) };
}
