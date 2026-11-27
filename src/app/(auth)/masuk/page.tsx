import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { TriangleAlert } from "lucide-react";
import { AuthFormSkeleton, AuthHeading } from "@/components/auth/auth-heading";
import { GoogleButton } from "@/components/auth/google-button";
import { SignInForm } from "@/components/auth/sign-in-form";
import { DEMO_ACCOUNTS } from "@/lib/backend/demo-store";
import { isDemoMode } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Masuk" };

const errorMessages: Record<string, string> = {
  tautan: "Tautan konfirmasi sudah tidak berlaku atau sudah pernah dipakai. Coba masuk, atau minta tautan baru.",
};

export default function MasukPage({ searchParams }: PageProps<"/masuk">) {
  return (
    <>
      <AuthHeading title="Masuk" description="Masuk untuk ikut kegiatan dan melihat jadwalmu." />
      <Suspense fallback={<AuthFormSkeleton />}>
        <SignIn searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function SignIn({ searchParams }: Pick<PageProps<"/masuk">, "searchParams">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  const error = typeof params.error === "string" ? errorMessages[params.error] : undefined;
  const demoAccounts = isDemoMode()
    ? [
        { label: "Admin", ...DEMO_ACCOUNTS.admin },
        { label: "Anggota", ...DEMO_ACCOUNTS.member },
      ]
    : undefined;

  return (
    <>
      {error && (
        <div className="mb-6 flex gap-3 rounded-2xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{error}</p>
        </div>
      )}
      {next && (
        <p className="mb-6 rounded-xl bg-navy-50 px-4 py-3 text-sm text-navy-700">
          Masuk dulu ya. Setelah itu kamu langsung kembali ke halaman tadi.
        </p>
      )}
      <GoogleButton next={next} />
      <div className="mt-6">
        <SignInForm next={next} demoAccounts={demoAccounts} />
      </div>
      <p className="mt-8 text-center text-sm text-muted-foreground">
        Belum punya akun?{" "}
        <Link
          href={next ? `/daftar?next=${encodeURIComponent(next)}` : "/daftar"}
          className="font-semibold text-navy-600 hover:text-cta"
        >
          Daftar akun
        </Link>
      </p>
    </>
  );
}
