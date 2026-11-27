import Link from "next/link";
import { LayoutDashboard, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentProfile } from "@/lib/auth";

/**
 * Tombol akun di navbar. Membaca sesi (cookie), jadi selalu dipasang di
 * dalam <Suspense fallback={<NavAuthSkeleton />}>.
 */
export async function NavAuth({ variant = "bar" }: { variant?: "bar" | "sheet" }) {
  const profile = await getCurrentProfile();

  if (profile) {
    const isAdmin = profile.role === "admin";
    const href = isAdmin ? "/admin" : "/dashboard";
    const Icon = isAdmin ? ShieldCheck : LayoutDashboard;
    return (
      <Button asChild variant="cta" size={variant === "sheet" ? "lg" : "default"} className={variant === "sheet" ? "w-full" : undefined}>
        <Link href={href}>
          <Icon data-icon="inline-start" />
          {isAdmin ? "Admin panel" : "Dashboard"}
        </Link>
      </Button>
    );
  }

  if (variant === "sheet") {
    return (
      <div className="grid gap-2">
        <Button asChild variant="cta" size="lg" className="w-full">
          <Link href="/daftar">Daftar akun</Link>
        </Button>
        <Button asChild variant="outline" size="lg" className="w-full">
          <Link href="/masuk">Masuk</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <Button asChild variant="outline" className="h-9 px-3 sm:h-10 sm:px-4">
        <Link href="/masuk">Masuk</Link>
      </Button>
      <Button asChild variant="cta" className="h-9 px-3 sm:h-10 sm:px-4">
        <Link href="/daftar">
          <span>
            Daftar<span className="hidden sm:inline"> akun</span>
          </span>
        </Link>
      </Button>
    </>
  );
}

export function NavAuthSkeleton() {
  return <Skeleton className="h-9 w-28 rounded-lg sm:h-10" />;
}
