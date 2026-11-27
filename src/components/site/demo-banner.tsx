import { Info } from "lucide-react";
import { isDemoMode } from "@/lib/supabase/env";

/** Penanda di layar saat data yang tampil adalah data contoh (development tanpa Supabase). */
export function DemoBanner() {
  if (!isDemoMode()) return null;
  return (
    <div className="border-b border-amber-200 bg-warning-soft text-[13px] text-amber-900">
      <div className="container-page flex items-center gap-2 py-2">
        <Info className="size-4 shrink-0" />
        <p>
          <span className="font-semibold">Mode contoh.</span> Supabase belum tersambung, jadi data yang tampil
          adalah data contoh. Isi <code className="font-mono text-xs">.env.local</code> untuk memakai data asli.
        </p>
      </div>
    </div>
  );
}
