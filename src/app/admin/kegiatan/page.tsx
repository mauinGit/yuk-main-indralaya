import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CalendarX2, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AdminPageHeader, AdminPageSkeleton, Panel } from "@/components/admin/admin-ui";
import { EventRowActions } from "@/components/admin/event-row-actions";
import { StatusBadge } from "@/components/ui-extra/status-badge";
import { requireAdmin } from "@/lib/auth";
import { backend } from "@/lib/backend";
import { formatShortDate, formatTimeRange } from "@/lib/datetime";
import { eventStatusLabel, fillPercent } from "@/lib/events";
import { cn } from "@/lib/utils";
import type { EventStatus } from "@/types/database";

export const metadata: Metadata = { title: "Kegiatan" };

const tabs: { value: EventStatus | "semua"; label: string }[] = [
  { value: "semua", label: "Semua" },
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "selesai", label: "Selesai" },
  { value: "dibatalkan", label: "Dibatalkan" },
];

export default function AdminEventsPage({ searchParams }: PageProps<"/admin/kegiatan">) {
  return (
    <>
      <AdminPageHeader
        title="Kegiatan"
        description="Kegiatan baru selalu tersimpan sebagai draft. Publish setelah tutor/PIC konfirmasi."
        actions={
          <Button asChild variant="cta">
            <Link href="/admin/kegiatan/baru">
              <Plus data-icon="inline-start" /> Buat kegiatan
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<AdminPageSkeleton rows={6} />}>
        <EventsTable searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function EventsTable({ searchParams }: Pick<PageProps<"/admin/kegiatan">, "searchParams">) {
  await requireAdmin();
  const params = await searchParams;
  const status = (typeof params.status === "string" ? params.status : "semua") as EventStatus | "semua";
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const all = await backend().adminListEvents();
  const counts = Object.fromEntries(tabs.map((t) => [t.value, t.value === "semua" ? all.length : all.filter((e) => e.status === t.value).length]));
  const events = all
    .filter((e) => status === "semua" || e.status === status)
    .filter((e) => !q || `${e.title} ${e.location} ${e.pic_name}`.toLowerCase().includes(q.toLowerCase()));

  const href = (s: string) => {
    const p = new URLSearchParams();
    if (s !== "semua") p.set("status", s);
    if (q) p.set("q", q);
    const qs = p.toString();
    return qs ? `/admin/kegiatan?${qs}` : "/admin/kegiatan";
  };

  return (
    <Panel>
      <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center lg:justify-between">
        <nav className="-mx-1 flex gap-1 overflow-x-auto px-1" aria-label="Filter status">
          {tabs.map((t) => (
            <Link
              key={t.value}
              href={href(t.value)}
              aria-current={status === t.value ? "page" : undefined}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-colors",
                status === t.value ? "bg-navy-600 text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {t.label}
              <span className={cn("text-xs", status === t.value ? "text-navy-100" : "text-muted-foreground")}>{counts[t.value]}</span>
            </Link>
          ))}
        </nav>
        <form className="relative w-full lg:w-72" action="/admin/kegiatan">
          {status !== "semua" && <input type="hidden" name="status" value={status} />}
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={q} placeholder="Cari kegiatan, lokasi, PIC…" className="pl-9" aria-label="Cari kegiatan" />
        </form>
      </div>

      {events.length === 0 ? (
        <Empty className="py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CalendarX2 />
            </EmptyMedia>
            <EmptyTitle>Tidak ada kegiatan</EmptyTitle>
            <EmptyDescription>{q ? "Coba kata kunci lain." : "Belum ada kegiatan dengan status ini."}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Kegiatan</TableHead>
              <TableHead>Jadwal</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Kuota</TableHead>
              <TableHead className="w-12 pr-5">
                <span className="sr-only">Aksi</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {events.map((e) => {
              const s = eventStatusLabel[e.status];
              return (
                <TableRow key={e.id}>
                  <TableCell className="max-w-[18rem] pl-5 whitespace-normal">
                    <Link href={`/admin/kegiatan/${e.id}`} className="font-semibold text-foreground hover:text-navy-600 hover:underline">
                      {e.title}
                    </Link>
                    <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{e.location}</p>
                  </TableCell>
                  <TableCell>
                    <p className="font-medium">{formatShortDate(e.starts_at)}</p>
                    <p className="text-xs text-muted-foreground">{formatTimeRange(e.starts_at, e.ends_at)}</p>
                  </TableCell>
                  <TableCell>
                    <StatusBadge tone={s.tone}>{s.label}</StatusBadge>
                  </TableCell>
                  <TableCell>
                    <div className="w-28">
                      <p className="text-xs font-medium">
                        {e.registered_count}/{e.quota} <span className="text-muted-foreground">({fillPercent(e)}%)</span>
                      </p>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-navy-500" style={{ width: `${fillPercent(e)}%` }} />
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="pr-5 text-right">
                    <EventRowActions id={e.id} slug={e.slug} published={e.status === "published"} />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </Panel>
  );
}
