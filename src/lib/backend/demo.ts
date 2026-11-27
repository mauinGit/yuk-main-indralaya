import "server-only";
import { cookies } from "next/headers";
import type { PublicEvent } from "@/lib/data/types";
import type { EventRow } from "@/types/database";
import { cancellationDeadline } from "@/lib/datetime";
import { demoDb, type DemoUser } from "./demo-store";
import {
  fail,
  ok,
  type Backend,
  type MyRegistration,
  type Participant,
  type RecentRegistration,
  type SessionProfile,
} from "./types";

/** Backend MODE CONTOH: aturan sama dengan fungsi SQL, data di memori. */

import { DEMO_SESSION_COOKIE } from "./constants";
export { DEMO_SESSION_COOKIE };

const now = () => Date.now();
const time = (iso: string) => new Date(iso).getTime();
const stamp = () => new Date().toISOString();

function withCategory(e: EventRow): PublicEvent {
  const c = demoDb().categories.find((x) => x.id === e.category_id);
  return {
    ...e,
    category: c && c.is_active
      ? { id: c.id, name: c.name, slug: c.slug, color: c.color, description: c.description, image_url: c.image_url }
      : null,
  };
}
const byStart = (a: EventRow, b: EventRow) => time(a.starts_at) - time(b.starts_at);

async function sessionUser(): Promise<DemoUser | null> {
  const id = (await cookies()).get(DEMO_SESSION_COOKIE)?.value;
  return id ? (demoDb().users.find((u) => u.id === id) ?? null) : null;
}
async function requireAdmin() {
  const user = await sessionUser();
  return user?.role === "admin" ? user : null;
}
const forbidden = () => fail("Kamu tidak punya akses untuk melakukan ini.", "forbidden");

function toSession(u: DemoUser): SessionProfile {
  return { id: u.id, full_name: u.full_name, role: u.role, email: u.email, whatsapp: u.whatsapp, domicile: u.domicile, consent_at: u.consent_at };
}

function setEventCount(eventId: string) {
  const db = demoDb();
  const ev = db.events.find((e) => e.id === eventId);
  if (ev) ev.registered_count = db.registrations.filter((r) => r.event_id === eventId && r.status === "registered").length;
}

function validateEvent(input: Pick<EventRow, "starts_at" | "ends_at" | "registration_deadline" | "price_type" | "price_amount">) {
  if (time(input.ends_at) <= time(input.starts_at)) return fail("Jam selesai harus setelah jam mulai.");
  if (time(input.registration_deadline) > time(input.starts_at)) return fail("Batas pendaftaran harus sebelum kegiatan dimulai.");
  if (input.price_type === "nominal" && !(input.price_amount && input.price_amount > 0))
    return fail("Isi nominal biaya kalau tipe biayanya nominal.");
  return null;
}

export const demoBackend: Backend = {
  // ------------------------------------------------------------------ publik
  async listEvents(filter) {
    const t = now();
    return demoDb()
      .events.filter((e) => e.status === "published")
      .filter((e) => !filter.featured || e.is_featured)
      .filter((e) => !filter.upcoming || time(e.starts_at) > t)
      .filter((e) => !filter.openOnly || time(e.registration_deadline) > t)
      .map(withCategory)
      .filter((e) => !filter.categorySlug || e.category?.slug === filter.categorySlug)
      .sort(byStart);
  },

  async getEventBySlug(slug) {
    const e = demoDb().events.find((x) => x.slug === slug && x.status === "published");
    return e ? withCategory(e) : null;
  },

  async listActiveCategories() {
    return demoDb()
      .categories.filter((c) => c.is_active)
      .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
  },

  async communityStats() {
    const db = demoDb();
    const t = now();
    return {
      memberCount: db.users.length,
      eventsHeld: db.events.filter((e) => e.status === "selesai" || (e.status === "published" && time(e.ends_at) < t)).length,
      activeCategories: db.categories.filter((c) => c.is_active).length,
    };
  },

  // ------------------------------------------------------------------ sesi
  async getSessionProfile() {
    const u = await sessionUser();
    return u ? toSession(u) : null;
  },

  async signIn(email, password) {
    const u = demoDb().users.find((x) => x.email === email.trim().toLowerCase());
    if (!u || u.password !== password) return fail("Email atau password salah.", "invalid_credentials");
    (await cookies()).set(DEMO_SESSION_COOKIE, u.id, { httpOnly: true, sameSite: "lax", path: "/" });
    return ok();
  },

  async signUp(input) {
    const db = demoDb();
    const email = input.email.trim().toLowerCase();
    if (db.users.some((u) => u.email === email)) return fail("Email ini sudah terdaftar. Silakan masuk.", "user_already_exists");
    const t = stamp();
    const user: DemoUser = {
      id: crypto.randomUUID(),
      full_name: input.full_name,
      email,
      password: input.password,
      whatsapp: input.whatsapp,
      domicile: input.domicile,
      role: "member",
      consent_at: t,
      created_at: t,
      updated_at: t,
    };
    db.users.push(user);
    // Mode contoh: tanpa email konfirmasi, langsung masuk.
    (await cookies()).set(DEMO_SESSION_COOKIE, user.id, { httpOnly: true, sameSite: "lax", path: "/" });
    return ok({ needsConfirmation: false });
  },

  async signInWithGoogle() {
    // Simulasi: masuk sebagai akun Google contoh yang profilnya belum lengkap.
    const db = demoDb();
    const email = "pengguna.google@gmail.com";
    let user = db.users.find((u) => u.email === email);
    if (!user) {
      const t = stamp();
      user = { id: crypto.randomUUID(), full_name: "Pengguna Google", email, password: crypto.randomUUID(), whatsapp: null, domicile: null, role: "member", consent_at: null, created_at: t, updated_at: t };
      db.users.push(user);
    }
    (await cookies()).set(DEMO_SESSION_COOKIE, user.id, { httpOnly: true, sameSite: "lax", path: "/" });
    return ok({ url: "/dashboard/profil?lengkapi=1" });
  },

  async signOut() {
    (await cookies()).delete(DEMO_SESSION_COOKIE);
  },

  async requestPasswordReset() {
    return ok(undefined, "Mode contoh: email tidak benar-benar dikirim.");
  },

  async updatePassword(password) {
    const u = await sessionUser();
    if (!u) return fail("Sesi reset sudah kedaluwarsa. Minta tautan baru.", "not_authenticated");
    u.password = password;
    return ok();
  },

  // ------------------------------------------------------------------ anggota
  async registerForEvent(eventId) {
    const db = demoDb();
    const u = await sessionUser();
    if (!u) return fail("Silakan masuk dulu untuk ikut kegiatan.", "not_authenticated");
    if (!u.whatsapp) return fail("Lengkapi nomor WhatsApp di profil dulu, ya.", "profile_incomplete");
    const ev = db.events.find((e) => e.id === eventId);
    if (!ev) return fail("Kegiatan tidak ditemukan.", "not_found");
    if (ev.status !== "published") return fail("Kegiatan ini sedang tidak membuka pendaftaran.", "not_open");
    if (now() > time(ev.registration_deadline) || now() >= time(ev.starts_at))
      return fail("Pendaftaran untuk kegiatan ini sudah ditutup.", "deadline_passed");
    const mine = db.registrations.filter((r) => r.event_id === eventId && r.user_id === u.id);
    if (mine.some((r) => r.status === "registered")) return fail("Kamu sudah terdaftar di kegiatan ini.", "already_registered");
    if (ev.registered_count >= ev.quota) return fail("Maaf, kuota kegiatan ini sudah penuh.", "quota_full");
    const old = mine.find((r) => r.status === "cancelled");
    if (old) {
      Object.assign(old, { status: "registered", cancelled_at: null, attended: null, registered_at: stamp() });
    } else {
      db.registrations.push({
        id: crypto.randomUUID(),
        event_id: eventId,
        user_id: u.id,
        status: "registered",
        attended: null,
        registered_at: stamp(),
        cancelled_at: null,
        created_at: stamp(),
      });
    }
    setEventCount(eventId);
    return ok(undefined, "Kamu terdaftar! Sampai jumpa di lokasi.");
  },

  async cancelRegistration(eventId) {
    const db = demoDb();
    const u = await sessionUser();
    if (!u) return fail("Silakan masuk dulu.", "not_authenticated");
    const ev = db.events.find((e) => e.id === eventId);
    if (!ev) return fail("Kegiatan tidak ditemukan.", "not_found");
    const reg = db.registrations.find((r) => r.event_id === eventId && r.user_id === u.id && r.status === "registered");
    if (!reg) return fail("Kamu tidak terdaftar di kegiatan ini.", "not_registered");
    if (now() >= cancellationDeadline(ev.starts_at).getTime())
      return fail("Pembatalan hanya bisa dilakukan paling lambat H-1 sebelum kegiatan.", "cancel_closed");
    Object.assign(reg, { status: "cancelled", cancelled_at: stamp() });
    setEventCount(eventId);
    return ok(undefined, "Pendaftaran dibatalkan. Kursimu sudah dilepas.");
  },

  async listMyRegistrations() {
    const u = await sessionUser();
    if (!u) return [];
    const db = demoDb();
    return db.registrations
      .filter((r) => r.user_id === u.id)
      .map((r) => ({ ...r, event: withCategory(db.events.find((e) => e.id === r.event_id)!) }))
      .filter((r) => r.event)
      .sort((a, b) => time(b.registered_at) - time(a.registered_at)) as MyRegistration[];
  },

  async updateMyProfile(input) {
    const u = await sessionUser();
    if (!u) return fail("Silakan masuk dulu.", "not_authenticated");
    Object.assign(u, input, { updated_at: stamp() });
    return ok(undefined, "Profil tersimpan.");
  },

  async giveConsent() {
    const u = await sessionUser();
    if (!u) return fail("Silakan masuk dulu.", "not_authenticated");
    u.consent_at ??= stamp();
    return ok();
  },

  async listVisibleAnnouncements() {
    return demoDb()
      .announcements.filter((a) => time(a.publish_at) <= now())
      .sort((a, b) => time(b.publish_at) - time(a.publish_at))
      .slice(0, 5);
  },

  // ------------------------------------------------------------------ admin
  async adminOverview() {
    const db = demoDb();
    const t = now();
    const recent: RecentRegistration[] = db.registrations
      .filter((r) => r.status === "registered")
      .sort((a, b) => time(b.registered_at) - time(a.registered_at))
      .slice(0, 8)
      .map((r) => {
        const u = db.users.find((x) => x.id === r.user_id)!;
        const e = db.events.find((x) => x.id === r.event_id)!;
        return {
          ...r,
          profile: { id: u.id, full_name: u.full_name },
          event: { id: e.id, title: e.title, slug: e.slug, starts_at: e.starts_at },
        };
      });
    return {
      memberCount: db.users.length,
      upcomingCount: db.events.filter((e) => e.status === "published" && time(e.starts_at) > t).length,
      categoryCount: db.categories.filter((c) => c.is_active).length,
      upcoming: db.events
        .filter((e) => e.status === "published" && time(e.starts_at) > t)
        .sort(byStart)
        .slice(0, 5)
        .map(withCategory),
      recent,
    };
  },

  async adminListEvents() {
    return [...demoDb().events].sort((a, b) => time(b.starts_at) - time(a.starts_at)).map(withCategory);
  },

  async adminGetEvent(id) {
    const e = demoDb().events.find((x) => x.id === id);
    return e ? withCategory(e) : null;
  },

  async adminCreateEvent(slug, input) {
    const admin = await requireAdmin();
    if (!admin) return forbidden();
    const invalid = validateEvent(input);
    if (invalid) return invalid;
    const t = stamp();
    const id = crypto.randomUUID();
    demoDb().events.push({
      ...input,
      id,
      slug,
      registered_count: 0,
      status: "draft",
      tutor_confirmed: false,
      published_by: null,
      published_at: null,
      created_by: admin.id,
      created_at: t,
      updated_at: t,
    });
    return ok({ id }, "Kegiatan tersimpan sebagai draft.");
  },

  async adminUpdateEvent(id, input) {
    if (!(await requireAdmin())) return forbidden();
    const ev = demoDb().events.find((e) => e.id === id);
    if (!ev) return fail("Kegiatan tidak ditemukan.", "not_found");
    const invalid = validateEvent(input);
    if (invalid) return invalid;
    if (input.quota < ev.registered_count) return fail("Kuota tidak boleh lebih kecil dari jumlah pendaftar saat ini.");
    Object.assign(ev, input, { updated_at: stamp() });
    return ok(undefined, "Perubahan tersimpan.");
  },

  async adminSetEventStatus(id, status, tutorConfirmed) {
    const admin = await requireAdmin();
    if (!admin) return forbidden();
    const db = demoDb();
    const ev = db.events.find((e) => e.id === id);
    if (!ev) return fail("Kegiatan tidak ditemukan.", "not_found");
    const confirmed = tutorConfirmed ?? ev.tutor_confirmed;
    if (status === "published" && !confirmed) return fail("Centang \"Tutor/PIC sudah konfirmasi\" dulu sebelum publish.");
    if (status === "draft" && ev.status !== "draft" && db.registrations.some((r) => r.event_id === id))
      return fail("Kegiatan yang sudah punya pendaftar tidak bisa dikembalikan ke draft. Batalkan kegiatan bila perlu.", "has_registrations");
    if (status === "published" && ev.status !== "published") {
      ev.published_at = stamp();
      ev.published_by = admin.id;
    }
    Object.assign(ev, { status, tutor_confirmed: confirmed, updated_at: stamp() });
    return ok();
  },

  async adminDeleteEvent(id) {
    if (!(await requireAdmin())) return forbidden();
    const db = demoDb();
    if (db.registrations.some((r) => r.event_id === id))
      return fail("Kegiatan ini sudah punya pendaftar, jadi tidak bisa dihapus. Batalkan saja kegiatannya.", "has_registrations");
    db.events = db.events.filter((e) => e.id !== id);
    return ok(undefined, "Kegiatan dihapus.");
  },

  async adminListCategories() {
    const db = demoDb();
    return [...db.categories]
      .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name))
      .map((c) => ({ ...c, event_count: db.events.filter((e) => e.category_id === c.id).length }));
  },

  async adminSaveCategory(id, input) {
    if (!(await requireAdmin())) return forbidden();
    const db = demoDb();
    if (db.categories.some((c) => c.id !== id && c.slug === input.slug)) return fail("Slug kategori sudah dipakai kategori lain.");
    if (db.categories.some((c) => c.id !== id && c.name.toLowerCase() === input.name.toLowerCase()))
      return fail("Nama kategori sudah ada.");
    if (id) {
      const c = db.categories.find((x) => x.id === id);
      if (!c) return fail("Kategori tidak ditemukan.", "not_found");
      Object.assign(c, input, { updated_at: stamp() });
      return ok({ id }, "Kategori tersimpan.");
    }
    const newId = crypto.randomUUID();
    db.categories.push({ ...input, id: newId, created_at: stamp(), updated_at: stamp() });
    return ok({ id: newId }, "Kategori dibuat.");
  },

  async adminListParticipants(eventId) {
    const db = demoDb();
    return db.registrations
      .filter((r) => r.event_id === eventId)
      .sort((a, b) => time(a.registered_at) - time(b.registered_at))
      .map((r) => {
        const u = db.users.find((x) => x.id === r.user_id)!;
        return {
          ...r,
          profile: { id: u.id, full_name: u.full_name, email: u.email, whatsapp: u.whatsapp, domicile: u.domicile },
        };
      }) as Participant[];
  },

  async adminSetAttendance(registrationId, attended) {
    if (!(await requireAdmin())) return forbidden();
    const r = demoDb().registrations.find((x) => x.id === registrationId);
    if (!r) return fail("Pendaftaran tidak ditemukan.", "not_found");
    r.attended = attended;
    return ok();
  },

  async adminListMembers(query) {
    const db = demoDb();
    const q = (query ?? "").trim().toLowerCase();
    return db.users
      .filter((u) => !q || [u.full_name, u.email, u.whatsapp ?? "", u.domicile ?? ""].some((v) => v.toLowerCase().includes(q)))
      .sort((a, b) => time(b.created_at) - time(a.created_at))
      .map(({ password: _password, ...u }) => ({
        ...u,
        registration_count: db.registrations.filter((r) => r.user_id === u.id && r.status === "registered").length,
        attended_count: db.registrations.filter((r) => r.user_id === u.id && r.attended).length,
      }));
  },

  async adminGetMember(id) {
    const db = demoDb();
    const u = db.users.find((x) => x.id === id);
    if (!u) return null;
    const { password: _password, ...profile } = u;
    return {
      profile,
      registrations: db.registrations
        .filter((r) => r.user_id === id)
        .map((r) => ({ ...r, event: withCategory(db.events.find((e) => e.id === r.event_id)!) }))
        .sort((a, b) => time(b.event.starts_at) - time(a.event.starts_at)) as MyRegistration[],
    };
  },

  async adminSetRole(userId, role) {
    if (!(await requireAdmin())) return forbidden();
    const db = demoDb();
    const u = db.users.find((x) => x.id === userId);
    if (!u) return fail("Anggota tidak ditemukan.", "not_found");
    if (u.role === "admin" && role === "member" && db.users.filter((x) => x.role === "admin").length <= 1)
      return fail("Minimal harus ada satu admin.", "last_admin");
    u.role = role;
    return ok(undefined, role === "admin" ? "Anggota dijadikan admin." : "Role diubah menjadi anggota.");
  },

  async adminListAnnouncements() {
    return [...demoDb().announcements].sort((a, b) => time(b.publish_at) - time(a.publish_at));
  },

  async adminSaveAnnouncement(id, input) {
    const admin = await requireAdmin();
    if (!admin) return forbidden();
    const db = demoDb();
    if (id) {
      const a = db.announcements.find((x) => x.id === id);
      if (!a) return fail("Pengumuman tidak ditemukan.", "not_found");
      Object.assign(a, input, { updated_at: stamp() });
    } else {
      db.announcements.push({ ...input, id: crypto.randomUUID(), created_by: admin.id, created_at: stamp(), updated_at: stamp() });
    }
    return ok(undefined, "Pengumuman tersimpan.");
  },

  async adminDeleteAnnouncement(id) {
    if (!(await requireAdmin())) return forbidden();
    const db = demoDb();
    db.announcements = db.announcements.filter((a) => a.id !== id);
    return ok(undefined, "Pengumuman dihapus.");
  },

  async slugExists(table, slug) {
    const db = demoDb();
    return (table === "events" ? db.events : db.categories).some((x) => x.slug === slug);
  },
};
