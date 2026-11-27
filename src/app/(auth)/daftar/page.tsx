import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthFormSkeleton, AuthHeading } from "@/components/auth/auth-heading";
import { GoogleButton } from "@/components/auth/google-button";
import { SignUpForm } from "@/components/auth/sign-up-form";

export const metadata: Metadata = { title: "Daftar akun" };

export default function DaftarPage({ searchParams }: PageProps<"/daftar">) {
  return (
    <>
      <AuthHeading title="Daftar akun" description="Cukup sekali. Setelah itu, ikut kegiatan tinggal satu klik." />
      <Suspense fallback={<AuthFormSkeleton fields={5} />}>
        <SignUp searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function SignUp({ searchParams }: Pick<PageProps<"/daftar">, "searchParams">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  return (
    <>
      <GoogleButton next={next} />
      <div className="mt-6">
        <SignUpForm next={next} />
      </div>
      <p className="mt-8 text-center text-sm text-muted-foreground">
        Sudah punya akun?{" "}
        <Link
          href={next ? `/masuk?next=${encodeURIComponent(next)}` : "/masuk"}
          className="font-semibold text-navy-600 hover:text-cta"
        >
          Masuk
        </Link>
      </p>
    </>
  );
}
