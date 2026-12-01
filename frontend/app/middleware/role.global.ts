import { useRole } from "~/composable/useRole";

export default defineNuxtRouteMiddleware((to) => {
  const { role, canManageUsers, canManageMaster } = useRole();

  if (to.path.startsWith("/master/user") && !canManageUsers.value) {
    return navigateTo("/");
  }
});
