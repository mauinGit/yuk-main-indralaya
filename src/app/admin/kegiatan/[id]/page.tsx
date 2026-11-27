import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminPageHeader, AdminPageSkeleton } from "@/components/admin/admin-ui";
import { EventForm } from "@/components/admin/event-form";
import { EventStatusPanel } from "@/components/admin/event-status-panel";
import { requireAdmin } from "@/lib/auth";
import { backend } from "@/lib/backend";
import { currentTimestamp, daysUntil, formatDateTime, toWibParts } from "@/lib/datetime";

export const metadata: Metadata = { title: "Edit kegiatan" };

export default function EditEventPage({ params }: PageProps<"/admin/kegiatan/[id]">) {
  return (
    <Suspense fallback={<AdminPageSkeleton rows={8} />}>
      <EditEvent params={params} />
    </Suspense>
  );
}

async function EditEvent({ params }: Pick<PageProps<"/admin/kegiatan/[id]">, "params">) {
  await requireAdmin();
  const { id } = await params;
  const [event, categories, participants] = await Promise.all([
    backend().adminGetEvent(id),
    backend().adminListCategories(),
    backend().adminListParticipants(id),
  ]);
  if (!event) notFound();

  const now = currentTimestamp();
  const start = toWibParts(event.starts_at);
  const end = toWibParts(event.ends_at);
  const deadline = toWibParts(event.registration_deadline);

  return (
    <>
      <AdminPageHeader
        eyebrow={<Link href="/admin/kegiatan" className="hover:underline">Kegiatan</Link>}
        title={event.title}
        description={`${formatDateTime(event.starts_at)} WIB · ${event.location}`}
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="order-2 min-w-0 xl:order-1">
          <EventForm
            eventId={event.id}
            minQuota={Math.max(event.registered_count, 1)}
            categories={categories.map((c) => ({ id: c.id, name: c.name, is_active: c.is_active }))}
            defaults={{
              category: event.category_id,
              date: start.date,
              start_time: start.time,
              end_time: end.time,
              location: event.location,
              maps_url: event.maps_url ?? "",
              pic_name: event.pic_name,
              quota: event.quota,
              deadline_date: deadline.date,
              deadline_time: deadline.time,
              price_type: event.price_type,
              price_amount: event.price_amount,
            }}
          />
        </div>
        <aside className="order-1 xl:order-2">
          <div className="xl:sticky xl:top-20">
            <EventStatusPanel
              id={event.id}
              slug={event.slug}
              title={event.title}
              status={event.status}
              daysUntil={daysUntil(event.starts_at, now)}
              isPast={new Date(event.starts_at).getTime() <= now}
              hasRegistrations={participants.length > 0}
              registeredCount={event.registered_count}
              publishedLabel={event.published_at ? formatDateTime(event.published_at) : null}
            />
          </div>
        </aside>
      </div>
    </>
  );
}
