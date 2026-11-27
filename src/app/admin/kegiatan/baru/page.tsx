import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminPageHeader, AdminPageSkeleton } from "@/components/admin/admin-ui";
import { EventForm } from "@/components/admin/event-form";
import { requireAdmin } from "@/lib/auth";
import { backend } from "@/lib/backend";
import { currentTimestamp, toWibParts } from "@/lib/datetime";

export const metadata: Metadata = { title: "Buat kegiatan" };

export default function NewEventPage() {
  return (
    <>
      <AdminPageHeader
        eyebrow={<Link href="/admin/kegiatan" className="hover:underline">Kegiatan</Link>}
        title="Buat kegiatan"
        description="Kegiatan baru tersimpan sebagai draft dan belum terlihat publik."
      />
      <Suspense fallback={<AdminPageSkeleton rows={8} />}>
        <NewEventForm />
      </Suspense>
    </>
  );
}

async function NewEventForm() {
  await requireAdmin();
  const categories = await backend().adminListCategories();

  // Default: Sabtu terdekat (minimal 2 hari lagi), 08.00–10.00, batas daftar H-1 23.59.
  const today = new Date(`${toWibParts(currentTimestamp()).date}T12:00:00+07:00`);
  let diff = (6 - today.getUTCDay() + 7) % 7;
  if (diff < 2) diff += 7;
  const date = toWibParts(today.getTime() + diff * 86_400_000).date;
  const deadline = toWibParts(today.getTime() + (diff - 1) * 86_400_000).date;

  return (
    <EventForm
      categories={categories.map((c) => ({ id: c.id, name: c.name, is_active: c.is_active }))}
      defaults={{
        category: "",
        date,
        start_time: "08:00",
        end_time: "10:00",
        location: "",
        maps_url: "",
        pic_name: "",
        quota: 20,
        deadline_date: deadline,
        deadline_time: "23:59",
        price_type: "gratis",
        price_amount: null,
      }}
    />
  );
}
