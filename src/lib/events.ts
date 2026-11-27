import type { EventRow } from "@/types/database";

type QuotaFields = Pick<EventRow, "quota" | "registered_count">;
type StateFields = QuotaFields &
  Pick<EventRow, "status" | "starts_at" | "registration_deadline">;

export const seatsLeft = (e: QuotaFields) => Math.max(e.quota - e.registered_count, 0);
export const isFull = (e: QuotaFields) => seatsLeft(e) === 0;
export const fillPercent = (e: QuotaFields) =>
  e.quota > 0 ? Math.min(Math.round((e.registered_count / e.quota) * 100), 100) : 0;

/** Sisa kursi sedikit (≤ 20% atau ≤ 3 kursi). */
export const isAlmostFull = (e: QuotaFields) => {
  const left = seatsLeft(e);
  return left > 0 && (left <= 3 || left / e.quota <= 0.2);
};

export type RegistrationState = "open" | "full" | "closed" | "past" | "unavailable";

/** Status pendaftaran untuk ditampilkan ke pengunjung. */
export function registrationState(e: StateFields, now: number = Date.now()): RegistrationState {
  if (e.status !== "published") return "unavailable";
  if (new Date(e.starts_at).getTime() <= now) return "past";
  if (new Date(e.registration_deadline).getTime() < now) return "closed";
  if (isFull(e)) return "full";
  return "open";
}

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

/** "Gratis" · "Rp35.000" · "Donasi sukarela" */
export function formatPrice(e: Pick<EventRow, "price_type" | "price_amount">) {
  if (e.price_type === "gratis") return "Gratis";
  if (e.price_type === "donasi") return "Donasi sukarela";
  return rupiah.format(e.price_amount ?? 0).replace(/\s/g, "");
}

type WithCategory = Pick<EventRow, "cover_url" | "description"> & {
  category: { image_url: string | null; description: string | null } | null;
};

/** Foto sesi: foto khusus sesi kalau ada, kalau tidak pakai foto kategori. */
export const eventCover = (e: WithCategory) => e.cover_url || e.category?.image_url || null;

/** Deskripsi sesi: catatan khusus sesi kalau ada, kalau tidak pakai deskripsi kategori. */
export const eventDescription = (e: WithCategory) => e.description || e.category?.description || "";

export type StatusTone = "success" | "warning" | "danger" | "muted" | "info";

/** Label status pendaftaran milik anggota (untuk "Kegiatan saya" & riwayat). */
export function registrationLabel(
  reg: { status: "registered" | "cancelled"; attended: boolean | null },
  event: Pick<EventRow, "status" | "starts_at">,
  now: number,
): { label: string; tone: StatusTone } {
  if (reg.status === "cancelled") return { label: "Kamu batalkan", tone: "muted" };
  if (event.status === "dibatalkan") return { label: "Dibatalkan pengurus", tone: "danger" };
  if (new Date(event.starts_at).getTime() > now) return { label: "Terdaftar", tone: "success" };
  if (reg.attended === true) return { label: "Hadir", tone: "success" };
  if (reg.attended === false) return { label: "Tidak hadir", tone: "danger" };
  return { label: "Menunggu absensi", tone: "warning" };
}

export const eventStatusLabel: Record<EventRow["status"], { label: string; tone: StatusTone }> = {
  draft: { label: "Draft", tone: "muted" },
  published: { label: "Published", tone: "success" },
  selesai: { label: "Selesai", tone: "info" },
  dibatalkan: { label: "Dibatalkan", tone: "danger" },
};

export const eventTypeLabel: Record<EventRow["type"], string> = {
  rutin: "Rutin",
  khusus: "Event khusus",
};
