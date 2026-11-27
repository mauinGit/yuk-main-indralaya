import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminPageHeader, AdminPageSkeleton } from "@/components/admin/admin-ui";
import { CategoryManager } from "@/components/admin/category-manager";
import { requireAdmin } from "@/lib/auth";
import { backend } from "@/lib/backend";
import { isDemoMode } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Kategori" };

export default function CategoriesPage() {
  return (
    <>
      <AdminPageHeader
        title="Kategori"
        description="Nama, deskripsi, dan foto tiap kegiatan. Diisi sekali di sini, lalu dipakai otomatis untuk setiap sesi."
      />
      <Suspense fallback={<AdminPageSkeleton />}>
        <Categories />
      </Suspense>
    </>
  );
}

async function Categories() {
  await requireAdmin();
  const categories = await backend().adminListCategories();
  return <CategoryManager categories={categories} demo={isDemoMode()} />;
}
