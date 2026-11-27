import { LogOut } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentProfile } from "@/lib/auth";
import { signOutAction } from "@/actions/auth";

/** Info admin yang login + tombol keluar, di kaki sidebar. */
export async function AdminUser() {
  const profile = await getCurrentProfile();
  if (!profile) return null;
  const initials = profile.full_name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <div className="flex items-center gap-2.5 px-1 py-1 group-data-[collapsible=icon]:px-0">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-navy-600 text-xs font-bold text-white">
        {initials}
      </span>
      <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
        <p className="truncate text-sm font-semibold">{profile.full_name}</p>
        <p className="truncate text-xs text-muted-foreground">{profile.email}</p>
      </div>
      <form action={signOutAction} className="group-data-[collapsible=icon]:hidden">
        <button
          type="submit"
          className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label="Keluar"
          title="Keluar"
        >
          <LogOut className="size-4" />
        </button>
      </form>
    </div>
  );
}

export function AdminUserSkeleton() {
  return <Skeleton className="h-10 w-full rounded-lg" />;
}
