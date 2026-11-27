import Link from "next/link";
import { ArrowLeft, CalendarCheck, Users } from "lucide-react";
import { Logo } from "@/components/site/logo";
import { DemoBanner } from "@/components/site/demo-banner";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <DemoBanner />
      <div className="grid flex-1 lg:grid-cols-[1fr_1.1fr]">
        {/* Panel brand (desktop) */}
        <aside className="relative hidden overflow-hidden bg-navy-600 p-12 text-white lg:flex lg:flex-col">
          <span className="absolute -top-24 -right-24 size-80 rounded-full bg-navy-500" aria-hidden="true" />
          <span className="absolute -bottom-20 -left-16 size-72 rounded-full bg-cta/90" aria-hidden="true" />
          <span className="absolute right-16 bottom-40 size-24 rounded-full bg-success/80" aria-hidden="true" />
          <div className="relative">
            <Logo tone="light" />
          </div>
          <div className="relative mt-auto max-w-md">
            <h2 className="text-3xl leading-tight font-extrabold">Satu akun untuk semua kegiatan akhir pekan.</h2>
            <ul className="mt-6 space-y-3 text-navy-100">
              <li className="flex items-center gap-3">
                <CalendarCheck className="size-5 shrink-0 text-white" aria-hidden="true" />
                Ikut kegiatan cukup satu klik, jadwal tersimpan otomatis.
              </li>
              <li className="flex items-center gap-3">
                <Users className="size-5 shrink-0 text-white" aria-hidden="true" />
                Tahu sisa kuota sebelum datang.
              </li>
            </ul>
          </div>
        </aside>

        {/* Konten */}
        <div className="flex flex-col px-4 py-6 sm:px-8">
          <div className="flex items-center justify-between">
            <span className="lg:hidden">
              <Logo />
            </span>
            <Link
              href="/"
              className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-navy-600"
            >
              <ArrowLeft className="size-4" />
              Beranda
            </Link>
          </div>
          <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">{children}</main>
        </div>
      </div>
    </>
  );
}
