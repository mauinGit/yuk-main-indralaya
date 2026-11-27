import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/site/logo";

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b">
        <div className="container-page flex h-16 items-center">
          <Logo />
        </div>
      </header>
      <main className="container-page flex flex-1 flex-col items-center justify-center py-20 text-center">
        <p className="text-sm font-semibold text-cta">Error 404</p>
        <h1 className="mt-2 text-3xl font-extrabold text-navy-600 sm:text-4xl">Halaman tidak ditemukan</h1>
        <p className="mt-3 max-w-md text-muted-foreground">
          Halaman yang kamu cari tidak ada atau sudah dipindahkan. Yuk kembali ke beranda atau lihat jadwal
          kegiatan.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild variant="cta" size="lg">
            <Link href="/kegiatan">Lihat kegiatan</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/">Ke beranda</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
