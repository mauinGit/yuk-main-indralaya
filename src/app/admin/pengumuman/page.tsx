import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminPageHeader, AdminPageSkeleton } from "@/components/admin/admin-ui";
import { AnnouncementManager } from "@/components/admin/announcement-manager";
import { requireAdmin } from "@/lib/auth";
import { backend } from "@/lib/backend";
import { currentTimestamp, formatDateTime, toWibParts } from "@/lib/datetime";

export const metadata: Metadata = { title: "Pengumuman" };

export default function AnnouncementsPage() {
  return (
    <>
      <AdminPageHeader title="Pengumuman" description="Info singkat untuk semua anggota, tampil di dashboard mereka." />
      <Suspense fallback={<AdminPageSkeleton />}>
        <Announcements />
      </Suspense>
    </>
  );
}

async function Announcements() {
  await requireAdmin();
  const items = await backend().adminListAnnouncements();
  const now = currentTimestamp();
  return (
    <AnnouncementManager
      now={toWibParts(now)}
      items={items.map((a) => {
        const parts = toWibParts(a.publish_at);
        return {
          id: a.id,
          title: a.title,
          body: a.body,
          publishLabel: formatDateTime(a.publish_at),
          publishDate: parts.date,
          publishTime: parts.time,
          live: new Date(a.publish_at).getTime() <= now,
        };
      })}
    />
  );
}
