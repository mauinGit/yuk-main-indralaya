import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight, Search, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AdminPageHeader, AdminPageSkeleton } from "@/components/admin/admin-ui";
import { StatusBadge } from "@/components/ui-extra/status-badge";
import { requireAdmin } from "@/lib/auth";
import { backend } from "@/lib/backend";
import { formatShortDate } from "@/lib/datetime";
import { formatWhatsapp } from "@/lib/phone";

export const metadata: Metadata = { title: "Anggota" };

export default function MembersPage({ searchParams }: PageProps<"/admin/anggota">) {
  return (
    <>
      <AdminPageHeader title="Anggota" description="Semua akun yang terdaftar. Klik nama untuk melihat riwayat kegiatan dan mengubah role." />
      <Suspense fallback={<AdminPageSkeleton rows={8} />}>
        <Members searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Members({ searchParams }: Pick<PageProps<"/admin/anggota">, "searchParams">) {
  await requireAdmin();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const members = await backend().adminListMembers(q);

  return (
    <div className="rounded-2xl border bg-white">
      <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
        <form className="relative w-full sm:w-80" action="/admin/anggota">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={q} placeholder="Cari nama, email, WA, domisili…" className="pl-9" aria-label="Cari anggota" />
        </form>
        <p className="text-sm text-muted-foreground">
          {members.length} {q ? "hasil" : "anggota"}
        </p>
      </div>
      {members.length === 0 ? (
        <Empty className="py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Users />
            </EmptyMedia>
            <EmptyTitle>{q ? "Tidak ditemukan" : "Belum ada anggota"}</EmptyTitle>
            <EmptyDescription>{q ? `Tidak ada anggota yang cocok dengan "${q}".` : "Anggota muncul setelah mendaftar akun."}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Nama</TableHead>
              <TableHead>WhatsApp</TableHead>
              <TableHead>Domisili</TableHead>
              <TableHead>Bergabung</TableHead>
              <TableHead>Kegiatan</TableHead>
              <TableHead>Role</TableHead>
              <TableHead className="w-10 pr-5" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((m) => (
              <TableRow key={m.id}>
                <TableCell className="pl-5">
                  <Link href={`/admin/anggota/${m.id}`} className="font-semibold hover:text-navy-600 hover:underline">
                    {m.full_name}
                  </Link>
                  <p className="text-xs text-muted-foreground">{m.email}</p>
                </TableCell>
                <TableCell className="tabular-nums">{m.whatsapp ? formatWhatsapp(m.whatsapp) : "–"}</TableCell>
                <TableCell>{m.domicile ?? "–"}</TableCell>
                <TableCell>{formatShortDate(m.created_at)}</TableCell>
                <TableCell>
                  {m.registration_count}
                  <span className="text-xs text-muted-foreground"> · hadir {m.attended_count}</span>
                </TableCell>
                <TableCell>
                  <StatusBadge tone={m.role === "admin" ? "info" : "muted"}>{m.role === "admin" ? "Admin" : "Anggota"}</StatusBadge>
                </TableCell>
                <TableCell className="pr-5">
                  <Link href={`/admin/anggota/${m.id}`} aria-label={`Detail ${m.full_name}`} className="text-muted-foreground hover:text-navy-600">
                    <ChevronRight className="size-4" />
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
