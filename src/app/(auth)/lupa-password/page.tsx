import type { Metadata } from "next";
import Link from "next/link";
import { AuthHeading } from "@/components/auth/auth-heading";
import { ForgotPasswordForm } from "@/components/auth/password-forms";
import { isDemoMode } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Lupa password" };

export default function LupaPasswordPage() {
  return (
    <>
      <AuthHeading
        title="Lupa password"
        description="Masukkan email akunmu. Kami kirim tautan untuk membuat password baru."
      />
      <ForgotPasswordForm demo={isDemoMode()} />
      <p className="mt-8 text-center text-sm text-muted-foreground">
        Sudah ingat?{" "}
        <Link href="/masuk" className="font-semibold text-navy-600 hover:text-cta">
          Kembali masuk
        </Link>
      </p>
    </>
  );
}
