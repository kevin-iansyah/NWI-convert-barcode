/** Ambil pesan error dari respons backend; validasi NestJS bisa berupa array pesan. */
export function errorMessage(err: any, fallback: string): string {
  const message = err?.data?.message;
  if (Array.isArray(message)) return message.join(", ");
  return message || fallback;
}
