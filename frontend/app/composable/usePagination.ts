import { ref, watch } from "vue";

interface PageMetaLike {
  total: number;
  limit: number;
  totalPages: number;
}

/**
 * State paginasi untuk halaman list. Nomor halaman disimpan di query URL (?page=3)
 * supaya reload / tombol Back tidak kembali ke halaman 1.
 */
export function usePagination(defaultSize = 20) {
  const route = useRoute();
  const router = useRouter();

  const page = ref(Math.max(1, Number(route.query.page) || 1));
  const pageSize = ref(defaultSize);
  const total = ref(0);
  const totalPages = ref(1);

  watch(page, (p) => {
    router.replace({ query: { ...route.query, page: p > 1 ? String(p) : undefined } });
  });

  function applyMeta(meta: PageMetaLike) {
    total.value = meta.total;
    pageSize.value = meta.limit;
    totalPages.value = meta.totalPages;
    // Halaman terakhir ikut habis (mis. setelah menghapus) -> mundur ke halaman terakhir
    if (page.value > meta.totalPages) page.value = meta.totalPages;
  }

  // Panggil saat filter berubah
  function reset() {
    page.value = 1;
  }

  return { page, pageSize, total, totalPages, applyMeta, reset };
}
