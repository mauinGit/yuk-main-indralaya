import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { AuthFormSkeleton, AuthHeading } from "@/components/auth/auth-heading";
import { ResetPasswordForm } from "@/components/auth/password-forms";
import { getCurrentProfile } from "@/lib/auth";

export const metadata: Metadata = { title: "Buat password baru" };

export default function ResetPasswordPage() {
  return (
    <>
      <AuthHeading title="Buat password baru" description="Gunakan minimal 8 karakter yang mudah kamu ingat." />
      <Suspense fallback={<AuthFormSkeleton />}>
        <ResetGate />
      </Suspense>
    </>
  );
}

async function ResetGate() {
  const profile = await getCurrentProfile();
  if (!profile) {
    return (
      <div className="rounded-2xl border bg-white p-6">
        <p className="text-sm leading-relaxed text-muted-foreground">
          Tautan reset password sudah tidak berlaku atau belum dibuka dari email. Minta tautan baru, lalu buka dari
          perangkat yang sama.
        </p>
        <Button asChild variant="cta" className="mt-5">
          <Link href="/lupa-password">Minta tautan baru</Link>
        </Button>
      </div>
    );
  }
  return <ResetPasswordForm />;
}
