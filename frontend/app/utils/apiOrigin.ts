/** Origin API yang selalu valid, baik apiBaseUrl berupa URL penuh (lokal) maupun path relatif (server). */
export function apiOrigin(): string {
  const base = String(useRuntimeConfig().public.apiBaseUrl ?? "");
  return new URL(base, useRequestURL().origin).origin;
}
