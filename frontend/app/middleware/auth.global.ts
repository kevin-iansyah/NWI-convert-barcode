export default defineNuxtRouteMiddleware((to) => {
  const token = useCookie("qc_checksheet_token");

  // KONDISI 1: User BELUM LOGIN dan coba akses halaman terproteksi
  if (!token.value && to.path !== "/login") {
    return navigateTo("/login", { replace: true });
  }

  // KONDISI 2: User SUDAH LOGIN tapi iseng buka /login
  if (token.value && to.path === "/login") {
    return navigateTo("/", { replace: true });
  }
});
