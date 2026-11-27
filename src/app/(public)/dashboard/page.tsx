import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, CalendarX2, CircleCheck, LogOut, Mail, MapPin, Megaphone, Phone, TriangleAlert, UserPen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OpenEventCard } from "@/components/dashboard/open-event-card";
import { RegistrationItem } from "@/components/dashboard/registration-item";
import { requireMember } from "@/lib/auth";
import { backend } from "@/lib/backend";
import { getUpcomingEvents } from "@/lib/data/public";
import { getMyRegistrations } from "@/lib/data/member";
import { currentTimestamp, formatShortDate } from "@/lib/datetime";
import { formatWhatsapp } from "@/lib/phone";
import { signOutAction } from "@/actions/auth";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <div className="container-page py-6 sm:py-10">
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Dashboard({ searchParams }: Pick<PageProps<"/dashboard">, "searchParams">) {
  const profile = await requireMember("/dashboard");
  const [params, regs, upcoming, announcements] = await Promise.all([
    searchParams,
    getMyRegistrations(),
    getUpcomingEvents(),
    backend().listVisibleAnnouncements(),
  ]);
  const now = currentTimestamp();
  const time = (iso: string) => new Date(iso).getTime();

  const active = regs.filter((r) => r.status === "registered");
  const mine = active
    .filter((r) => time(r.event.starts_at) > now)
    .sort((a, b) => time(a.event.starts_at) - time(b.event.starts_at));
  const history = regs
    .filter((r) => time(r.event.starts_at) <= now || r.status === "cancelled")
    .sort((a, b) => time(b.event.starts_at) - time(a.event.starts_at));
  const registeredIds = new Set(active.map((r) => r.event_id));
  const openEvents = upcoming.filter((e) => !registeredIds.has(e.id) && time(e.registration_deadline) > now);

  const firstName = profile.full_name.split(" ")[0];
  const canJoin = Boolean(profile.whatsapp);
  const initials = profile.full_name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div className="space-y-10">
      {params.password === "diperbarui" && (
        <p className="flex items-center gap-2 rounded-xl bg-success-soft px-4 py-3 text-sm font-medium text-success-strong">
          <CircleCheck className="size-4" aria-hidden="true" /> Password baru tersimpan.
        </p>
      )}

      {/* Identitas profil */}
      <section aria-labelledby="profil-saya" className="relative overflow-hidden rounded-3xl bg-navy-600 p-6 text-white sm:p-8">
        <span className="absolute -top-16 -right-16 size-56 rounded-full bg-navy-500" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white text-lg font-extrabold text-navy-600 sm:size-16 sm:text-xl">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="text-sm text-navy-100">Halo, {firstName}!</p>
              <h1 id="profil-saya" className="truncate text-2xl font-extrabold sm:text-3xl">
                {profile.full_name}
              </h1>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white">
              <Link href="/dashboard/profil">
                <UserPen data-icon="inline-start" /> Edit profil
              </Link>
            </Button>
            <form action={signOutAction}>
              <Button type="submit" variant="ghost" className="text-navy-100 hover:bg-white/10 hover:text-white">
                <LogOut data-icon="inline-start" /> Keluar
              </Button>
            </form>
          </div>
        </div>
        <dl className="relative mt-6 grid gap-3 border-t border-white/15 pt-5 text-sm sm:grid-cols-3">
          {[
            { icon: Mail, label: "Email", value: profile.email },
            { icon: Phone, label: "WhatsApp", value: formatWhatsapp(profile.whatsapp) || "Belum diisi" },
            { icon: MapPin, label: "Domisili", value: profile.domicile ?? "Belum diisi" },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-3">
              <item.icon className="size-4 shrink-0 text-navy-200" aria-hidden="true" />
              <div className="min-w-0">
                <dt className="text-xs text-navy-200">{item.label}</dt>
                <dd className="truncate font-medium">{item.value}</dd>
              </div>
            </div>
          ))}
        </dl>
      </section>

      {!profile.whatsapp && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-warning-soft p-4 sm:flex-row sm:items-center">
          <TriangleAlert className="size-5 shrink-0 text-warning" aria-hidden="true" />
          <p className="flex-1 text-sm text-amber-900">
            Nomor WhatsApp kamu belum diisi. Lengkapi dulu supaya bisa ikut kegiatan.
          </p>
          <Button asChild size="sm" variant="outline">
            <Link href="/dashboard/profil">Lengkapi profil</Link>
          </Button>
        </div>
      )}

      {/* Kegiatan saya */}
      <section aria-labelledby="kegiatan-saya">
        <h2 id="kegiatan-saya" className="text-xl font-bold text-navy-600">
          Kegiatan saya
        </h2>
        <Tabs defaultValue="akan-datang" className="mt-4">
          <TabsList>
            <TabsTrigger value="akan-datang">Akan datang ({mine.length})</TabsTrigger>
            <TabsTrigger value="riwayat">Riwayat ({history.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="akan-datang" className="mt-4">
            {mine.length ? (
              <ul className="grid gap-3 lg:grid-cols-2">
                {mine.map((r) => (
                  <RegistrationItem key={r.id} reg={r} now={now} showCancel />
                ))}
              </ul>
            ) : (
              <Empty className="rounded-2xl border border-dashed bg-surface py-10">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <CalendarX2 />
                  </EmptyMedia>
                  <EmptyTitle>Belum ada kegiatan yang kamu ikuti</EmptyTitle>
                  <EmptyDescription>Pilih kegiatan di bawah, lalu klik &ldquo;Ikut kegiatan&rdquo;.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
          </TabsContent>
          <TabsContent value="riwayat" className="mt-4">
            {history.length ? (
              <ul className="grid gap-3 lg:grid-cols-2">
                {history.map((r) => (
                  <RegistrationItem key={r.id} reg={r} now={now} />
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl border border-dashed bg-surface p-8 text-center text-sm text-muted-foreground">
                Riwayat kegiatanmu akan muncul di sini setelah kegiatan selesai.
              </p>
            )}
          </TabsContent>
        </Tabs>
      </section>

      {/* Pengumuman */}
      <section aria-labelledby="pengumuman">
        <h2 id="pengumuman" className="flex items-center gap-2 text-xl font-bold text-navy-600">
          <Megaphone className="size-5" aria-hidden="true" /> Pengumuman
        </h2>
        {announcements.length ? (
          <ul className="mt-4 grid gap-3 lg:grid-cols-2">
            {announcements.map((a) => (
              <li key={a.id} className="rounded-2xl border border-l-4 border-l-cta bg-white p-4">
                <p className="text-xs text-muted-foreground">{formatShortDate(a.publish_at)}</p>
                <p className="mt-0.5 font-semibold text-foreground">{a.title}</p>
                <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-muted-foreground">{a.body}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 rounded-2xl border border-dashed bg-surface p-6 text-center text-sm text-muted-foreground">
            Belum ada pengumuman.
          </p>
        )}
      </section>

      {/* Kegiatan yang dibuka */}
      <section aria-labelledby="kegiatan-dibuka">
        <div className="flex items-end justify-between gap-3">
          <h2 id="kegiatan-dibuka" className="text-xl font-bold text-navy-600">
            Kegiatan yang dibuka
          </h2>
          <Link href="/kegiatan" className="inline-flex items-center gap-1 text-sm font-semibold text-navy-600 hover:text-cta">
            Semua jadwal <ArrowRight className="size-4" />
          </Link>
        </div>
        {openEvents.length ? (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {openEvents.slice(0, 6).map((e) => (
              <OpenEventCard key={e.id} event={e} now={now} canJoin={canJoin} />
            ))}
          </ul>
        ) : (
          <Empty className="mt-4 rounded-2xl border border-dashed bg-surface py-10">
            <EmptyHeader>
              <EmptyTitle>Belum ada kegiatan lain yang dibuka</EmptyTitle>
              <EmptyDescription>Cek lagi nanti, ya. Jadwal baru biasanya diumumkan di awal minggu.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button asChild variant="outline">
                <Link href="/kegiatan">Lihat jadwal</Link>
              </Button>
            </EmptyContent>
          </Empty>
        )}
      </section>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-44 w-full rounded-3xl" />
      <Skeleton className="h-7 w-40" />
      <Skeleton className="h-28 w-full rounded-2xl" />
      <Skeleton className="h-28 w-full rounded-2xl" />
    </div>
  );
}
