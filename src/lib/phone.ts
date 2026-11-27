/**
 * Nomor WhatsApp Indonesia. Disimpan dalam format 628xxxxxxxxx
 * (sama persis dengan fungsi SQL public.normalize_whatsapp).
 */
const NORMALIZED = /^628\d{8,11}$/;

/** "0812-3456-7890" / "+62 812 3456 7890" / "812..." → "6281234567890", atau null kalau tidak valid. */
export function normalizeWhatsapp(input: string | null | undefined): string | null {
  const digits = (input ?? "").replace(/\D/g, "");
  let n: string | null = null;
  if (digits.startsWith("08")) n = `62${digits.slice(1)}`;
  else if (digits.startsWith("628")) n = digits;
  else if (digits.startsWith("8")) n = `62${digits}`;
  return n && NORMALIZED.test(n) ? n : null;
}

export const isValidWhatsapp = (input: string) => normalizeWhatsapp(input) !== null;

/** "6281234567890" → "0812-3456-7890" untuk ditampilkan. */
export function formatWhatsapp(normalized: string | null | undefined) {
  if (!normalized) return "";
  const local = `0${normalized.slice(2)}`;
  return local.replace(/^(\d{4})(\d{4})(\d+)$/, "$1-$2-$3");
}

/** Tautan chat WhatsApp: https://wa.me/6281234567890 */
export function whatsappLink(normalized: string, message?: string) {
  const base = `https://wa.me/${normalized}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
