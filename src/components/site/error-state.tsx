"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RefreshCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Tampilan error yang ramah, dipakai oleh file error.tsx. */
export function ErrorState({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container-page flex flex-col items-center py-20 text-center sm:py-28">
      <span className="grid size-14 place-items-center rounded-2xl bg-cta-soft text-cta">
        <TriangleAlert className="size-7" aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-2xl font-extrabold text-navy-600 sm:text-3xl">Ada kendala saat memuat halaman</h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        Mungkin koneksi sedang tidak stabil. Coba muat ulang sebentar lagi. Kalau masih bermasalah, kabari
        pengurus lewat WhatsApp.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button variant="cta" size="lg" onClick={() => retry()}>
          <RefreshCw data-icon="inline-start" />
          Coba lagi
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/">Ke beranda</Link>
        </Button>
      </div>
    </div>
  );
}
