import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminUser, AdminUserSkeleton } from "@/components/admin/admin-user";
import { DemoBanner } from "@/components/site/demo-banner";

export const metadata: Metadata = {
  title: { default: "Admin panel", template: "%s · Admin Yuk Main Indralaya" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <SidebarProvider>
      <AdminSidebar
        footer={
          <Suspense fallback={<AdminUserSkeleton />}>
            <AdminUser />
          </Suspense>
        }
      />
      <SidebarInset className="min-w-0 bg-surface">
        <DemoBanner />
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-white/90 px-4 backdrop-blur sm:px-6">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-1 h-5" />
          <span className="text-sm font-semibold text-navy-600">Admin panel</span>
          <Link
            href="/"
            className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-navy-600"
          >
            Lihat website <ExternalLink className="size-3.5" />
          </Link>
        </header>
        <div className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
