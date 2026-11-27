import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminPageHeader, AdminPageSkeleton } from "@/components/admin/admin-ui";
import { RoleControl } from "@/components/admin/role-control";
import { RegistrationItem } from "@/components/dashboard/registration-item";
import { StatusBadge } from "@/components/ui-extra/status-badge";
import { requireAdmin } from "@/lib/auth";
import { backend } from "@/lib/backend";
import { currentTimestamp, formatDateTime } from "@/lib/datetime";
import { formatWhatsapp, whatsappLink } from "@/lib/phone";

export const metadata: Metadata = { title: "Detail anggota" };

export default function MemberDetailPage({ params }: PageProps<"/admin/anggota/[id]">) {
  return (
    <Suspense fallback={<AdminPageSkeleton rows={6} />}>
      <MemberDetail params={params} />
    </Suspense>
  );
}

async function MemberDetail({ params }: Pick<PageProps<"/admin/anggota/[id]">, "params">) {
  const admin = await requireAdmin();
  const { id } = await params;
  const detail = await backend().adminGetMember(id);
  if (!detail) notFound();
  const { profile, registrations } = detail;
  const now = currentTimestamp();
  const attended = registrations.filter((r) => r.attended).length;
  const active = registrations.filter((r) => r.status === "registered").length;

  return (
    <>
      <AdminPageHeader
        eyebrow={<Link href="/admin/anggota" className="hover:underline">Anggota</Link>}
        title={profile.full_name}
        description={`Bergabung ${formatDateTime(profile.created_at)}`}
      />
      <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="space-y-4">
          <section className="rounded-2xl border bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-navy-600">Profil</h2>
              <StatusBadge tone={profile.role === "admin" ? "info" : "muted"}>{profile.role === "admin" ? "Admin" : "Anggota"}</StatusBadge>
            </div>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-muted-foreground">Email</dt>
                <dd className="font-medium break-all">{profile.email}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">WhatsApp</dt>
                <dd className="flex items-center gap-2 font-medium">
                  {profile.whatsapp ? formatWhatsapp(profile.whatsapp) : "Belum diisi"}
                  {profile.whatsapp && (
                    <a href={whatsappLink(profile.whatsapp)} target="_blank" rel="noopener noreferrer" className="text-cta" aria-label="Chat WhatsApp">
                      <ExternalLink className="size-3.5" />
                    </a>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Domisili</dt>
                <dd className="font-medium">{profile.domicile ?? "Belum diisi"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Persetujuan data</dt>
                <dd className="font-medium">{profile.consent_at ? formatDateTime(profile.consent_at) : "Belum tercatat"}</dd>
              </div>
            </dl>
            <div className="mt-5 grid grid-cols-2 gap-2 text-center">
              <div className="rounded-xl bg-surface p-3">
                <p className="text-xl font-extrabold text-navy-600">{active}</p>
                <p className="text-xs text-muted-foreground">Terdaftar</p>
              </div>
              <div className="rounded-xl bg-surface p-3">
                <p className="text-xl font-extrabold text-navy-600">{attended}</p>
                <p className="text-xs text-muted-foreground">Hadir</p>
              </div>
            </div>
          </section>
          <section className="rounded-2xl border bg-white p-5">
            <h2 className="font-bold text-navy-600">Role</h2>
            <p className="mt-1 mb-4 text-sm text-muted-foreground">Admin punya akses penuh ke admin panel.</p>
            <RoleControl userId={profile.id} name={profile.full_name} role={profile.role} isSelf={profile.id === admin.id} />
          </section>
        </aside>

        <section className="min-w-0">
          <h2 className="mb-3 font-bold text-navy-600">Riwayat kegiatan ({registrations.length})</h2>
          {registrations.length ? (
            <ul className="space-y-3">
              {registrations.map((r) => (
                <RegistrationItem key={r.id} reg={r} now={now} />
              ))}
            </ul>
          ) : (
            <div className="rounded-2xl border border-dashed bg-white p-8 text-center text-sm text-muted-foreground">
              Belum pernah mendaftar kegiatan.
              <div className="mt-4">
                <Button asChild variant="outline" size="sm">
                  <Link href="/admin/kegiatan">Lihat kegiatan</Link>
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
