import Link from "next/link";
import { Suspense } from "react";
import { CalendarDays, Plus, Shapes, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AdminPageHeader, AdminPageSkeleton, Panel, StatCard } from "@/components/admin/admin-ui";
import { QuotaBar } from "@/components/events/seats-status";
import { requireAdmin } from "@/lib/auth";
import { backend } from "@/lib/backend";
import { formatDateTime, formatShortDate, formatTime } from "@/lib/datetime";

export default function AdminOverviewPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const admin = await requireAdmin();
  const data = await backend().adminOverview();

  return (
    <>
      <AdminPageHeader
        title={`Halo, ${admin.full_name.split(" ")[0]}`}
        description="Ringkasan komunitas hari ini."
        actions={
          <Button asChild variant="cta">
            <Link href="/admin/kegiatan/baru">
              <Plus data-icon="inline-start" /> Buat kegiatan
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Jumlah anggota" value={data.memberCount} icon={Users} highlight />
        <StatCard label="Kegiatan akan datang" value={data.upcomingCount} hint="Sesi yang sudah dipublish" icon={CalendarDays} />
        <StatCard label="Kegiatan tersedia" value={data.categoryCount} hint="Jenis kegiatan aktif" icon={Shapes} />
      </div>

      <div className="mt-6 grid gap-6">
        <Panel
          title="Kegiatan akan datang"
          actions={
            <Link href="/admin/kegiatan" className="text-sm font-semibold text-navy-600 hover:text-cta">
              Semua
            </Link>
          }
        >
          {data.upcoming.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-5">Kegiatan</TableHead>
                  <TableHead className="w-44 pr-5">Kuota</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.upcoming.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="pl-5 whitespace-normal">
                      <Link href={`/admin/kegiatan/${e.id}/peserta`} className="font-semibold hover:text-navy-600 hover:underline">
                        {e.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">{formatDateTime(e.starts_at)}</p>
                    </TableCell>
                    <TableCell className="pr-5">
                      <QuotaBar event={e} className="[&_span]:text-xs" />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="p-5 text-sm text-muted-foreground">Belum ada kegiatan published yang akan datang.</p>
          )}
        </Panel>

        <Panel title="Pendaftar terbaru">
          {data.recent.length ? (
            <ul className="divide-y">
              {data.recent.map((r) => (
                <li key={r.id} className="flex items-start gap-3 px-5 py-3">
                  <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-navy-50 text-xs font-bold text-navy-600">
                    {r.profile.full_name.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1 text-sm">
                    <p>
                      <Link href={`/admin/anggota/${r.profile.id}`} className="font-semibold hover:underline">
                        {r.profile.full_name}
                      </Link>{" "}
                      <span className="text-muted-foreground">mendaftar</span>
                    </p>
                    <p className="truncate text-muted-foreground">{r.event.title}</p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatShortDate(r.registered_at)}
                    <br />
                    {formatTime(r.registered_at)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-5 text-sm text-muted-foreground">Belum ada pendaftar.</p>
          )}
        </Panel>
      </div>
    </>
  );
}
