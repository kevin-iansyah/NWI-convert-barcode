export const useRole = () => {
  const userCookie = useCookie<any>("qc_checksheet_user");

  const role = computed(() => {
    try {
      if (!userCookie.value) return "";
      const userData = typeof userCookie.value === "string" ? JSON.parse(userCookie.value) : userCookie.value;

      return userData?.role || "";
    } catch (e) {
      return "";
    }
  });

  // Helper Role (sesuai UserRole enum di backend)
  const isSuperAdmin = computed(() => role.value === "SUPER_ADMIN");
  const isAdmin = computed(() => role.value === "ADMIN");
  const isOperator = computed(() => role.value === "OPERATOR");
  // PIC = karyawan yang hanya dipilih sebagai penanggung jawab di label, tidak login
  const isPic = computed(() => role.value === "PIC");
  // Karyawan UCI = untuk kasus konversi kode ke code
  const isUci = computed(() => role.value === "UCI");

  // Permission Matrix
  const canManageUsers = computed(() => isSuperAdmin.value);
  const canManageMaster = computed(() => ["SUPER_ADMIN", "ADMIN"].includes(role.value));
  const canPrintLabel = computed(() => ["SUPER_ADMIN", "ADMIN", "OPERATOR"].includes(role.value));
  const canViewReport = computed(() => ["SUPER_ADMIN", "ADMIN"].includes(role.value));

  const hasRole = (allowedRoles: string[]) => allowedRoles.includes(role.value);

  return {
    role,
    isSuperAdmin,
    isAdmin,
    isOperator,
    isPic,
    isUci,
    canManageUsers,
    canManageMaster,
    canPrintLabel,
    canViewReport,
    hasRole,
  };
};
