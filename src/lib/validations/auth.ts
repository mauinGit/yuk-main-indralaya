import { z } from "zod";
import { isValidWhatsapp } from "@/lib/phone";

const email = z
  .string()
  .trim()
  .min(1, "Email wajib diisi.")
  .pipe(z.email("Format email belum benar, contoh: nama@gmail.com."));

export const passwordRule = z
  .string()
  .min(8, "Password minimal 8 karakter.")
  .max(72, "Password maksimal 72 karakter.");

export const whatsappRule = z
  .string()
  .trim()
  .min(1, "Nomor WhatsApp wajib diisi.")
  .refine(isValidWhatsapp, "Gunakan nomor HP Indonesia yang diawali 08 atau 62, contoh 0812-3456-7890.");

export const fullNameRule = z
  .string()
  .trim()
  .min(2, "Nama minimal 2 huruf.")
  .max(100, "Nama maksimal 100 karakter.");

export const domicileRule = z
  .string()
  .trim()
  .min(2, "Isi domisili, misalnya Indralaya.")
  .max(100, "Domisili maksimal 100 karakter.");

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Password wajib diisi."),
});

export const signUpSchema = z.object({
  full_name: fullNameRule,
  email,
  whatsapp: whatsappRule,
  domicile: domicileRule,
  password: passwordRule,
  consent: z.boolean().refine((v) => v, "Centang persetujuan dulu untuk melanjutkan."),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password: passwordRule, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Konfirmasi password tidak sama." });

export const profileSchema = z.object({
  full_name: fullNameRule,
  whatsapp: whatsappRule,
  domicile: domicileRule,
  /** Hanya diminta kalau persetujuan belum tercatat (akun dari Google). */
  consent: z.boolean().optional(),
});

export type SignInValues = z.infer<typeof signInSchema>;
export type SignUpValues = z.infer<typeof signUpSchema>;
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
export type ProfileValues = z.infer<typeof profileSchema>;

/** Ambil pesan error pertama per field dari hasil zod (untuk dikirim balik dari server). */
export function fieldErrorsOf(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

/** Hanya izinkan redirect ke path internal (cegah open redirect). */
export function safeNext(next: string | null | undefined, fallback: string) {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
