import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { ProfileForm } from "@/components/dashboard/profile-form";
import { ResetPasswordForm } from "@/components/auth/password-forms";
import { requireMember } from "@/lib/auth";
import { formatWhatsapp } from "@/lib/phone";

export const metadata: Metadata = { title: "Edit profil" };

export default function ProfilPage() {
  return (
    <div className="container-page max-w-3xl py-6 sm:py-10">
      <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-navy-600">
        <ArrowLeft className="size-4" /> Kembali ke dashboard
      </Link>
      <h1 className="mt-4 text-2xl font-extrabold text-navy-600 sm:text-3xl">Edit profil</h1>
      <p className="mt-1 text-muted-foreground">Data ini hanya dipakai pengurus untuk urusan kegiatan.</p>
      <Suspense fallback={<Skeleton className="mt-8 h-96 rounded-2xl" />}>
        <ProfileSection />
      </Suspense>
    </div>
  );
}

async function ProfileSection() {
  const profile = await requireMember("/dashboard/profil");
  return (
    <div className="mt-8 space-y-6">
      {(!profile.whatsapp || !profile.consent_at) && (
        <p className="rounded-2xl border border-amber-200 bg-warning-soft p-4 text-sm text-amber-900">
          <span className="font-semibold">Satu langkah lagi.</span> Lengkapi nomor WhatsApp dan domisili supaya kamu
          bisa ikut kegiatan dan pengurus bisa menghubungimu.
        </p>
      )}
      <section className="rounded-2xl border bg-white p-5 sm:p-6">
        <h2 className="mb-5 font-bold text-navy-600">Data diri</h2>
        <ProfileForm
          needsConsent={!profile.consent_at}
          email={profile.email}
          defaults={{
            full_name: profile.full_name,
            whatsapp: formatWhatsapp(profile.whatsapp),
            domicile: profile.domicile ?? "",
          }}
        />
      </section>
      <section className="rounded-2xl border bg-white p-5 sm:p-6">
        <h2 className="font-bold text-navy-600">Ganti password</h2>
        <p className="mt-1 mb-5 text-sm text-muted-foreground">Minimal 8 karakter.</p>
        <ResetPasswordForm />
      </section>
    </div>
  );
}
