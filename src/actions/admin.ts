"use server";

import { backend, type ActionResult, type EventWrite } from "@/lib/backend";
import { fail, ok } from "@/lib/backend/types";
import { getCurrentProfile } from "@/lib/auth";
import { fromWibParts, toWibParts } from "@/lib/datetime";
import { randomSuffix, slugify } from "@/lib/slug";
import { fieldErrorsOf } from "@/lib/validations/auth";
import {
  announcementFormSchema,
  categoryFormSchema,
  eventFormSchema,
  type EventFormValues,
} from "@/lib/validations/admin";
import type { EventStatus, UserRole } from "@/types/database";
import { invalidate } from "./cache";

/** Setiap action admin mengecek role di server — jangan hanya mengandalkan UI/proxy. */
async function assertAdmin() {
  const profile = await getCurrentProfile();
  return profile?.role === "admin" ? profile : null;
}
const forbidden = () => fail("Hanya admin yang bisa melakukan ini.", "forbidden");
const invalid = (error: Parameters<typeof fieldErrorsOf>[0]) =>
  fail("Periksa lagi isian yang ditandai.", "invalid", fieldErrorsOf(error));

async function uniqueSlug(table: "events" | "categories", base: string) {
  let slug = base;
  for (let i = 0; i < 5 && (await backend().slugExists(table, slug)); i++) slug = `${base}-${randomSuffix()}`;
  return slug;
}

/** Kegiatan (kategori) yang dipilih. Nama, deskripsi, dan foto sesi diambil dari sini. */
async function findCategory(id: string) {
  return (await backend().adminListCategories()).find((c) => c.id === id) ?? null;
}

function toEventWrite(v: EventFormValues, category: { id: string; name: string }): EventWrite {
  return {
    title: category.name,
    category_id: category.id,
    type: "rutin",
    description: "",
    cover_url: null,
    starts_at: fromWibParts(v.date, v.start_time),
    ends_at: fromWibParts(v.date, v.end_time),
    location: v.location,
    maps_url: v.maps_url || null,
    pic_name: v.pic_name,
    quota: v.quota,
    registration_deadline: fromWibParts(v.deadline_date, v.deadline_time),
    price_type: v.price_type,
    price_amount: v.price_type === "nominal" ? v.price_amount : null,
    is_featured: false,
  };
}

const categoryMissing = () =>
  fail("Kegiatan tidak ditemukan. Pilih lagi dari daftar.", "invalid", { category: "Pilih kegiatan." });

// ------------------------------------------------------------------ kegiatan
export async function createEventAction(values: unknown): Promise<ActionResult<{ id: string }>> {
  if (!(await assertAdmin())) return forbidden();
  const parsed = eventFormSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);

  const category = await findCategory(parsed.data.category);
  if (!category) return categoryMissing();
  const slug = await uniqueSlug("events", `${category.slug}-${parsed.data.date}`);
  const result = await backend().adminCreateEvent(slug, toEventWrite(parsed.data, category));
  if (result.ok) invalidate("events");
  return result;
}

export async function updateEventAction(id: string, values: unknown): Promise<ActionResult> {
  if (!(await assertAdmin())) return forbidden();
  const parsed = eventFormSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);

  const category = await findCategory(parsed.data.category);
  if (!category) return categoryMissing();
  const result = await backend().adminUpdateEvent(id, toEventWrite(parsed.data, category));
  if (result.ok) invalidate("events");
  return result;
}

export async function publishEventAction(id: string, tutorConfirmed: boolean): Promise<ActionResult> {
  if (!(await assertAdmin())) return forbidden();
  if (!tutorConfirmed) return fail("Centang \"Tutor/PIC sudah konfirmasi\" dulu sebelum publish.", "tutor_not_confirmed");
  const result = await backend().adminSetEventStatus(id, "published", true);
  if (result.ok) invalidate("events", "stats");
  return result.ok ? ok(undefined, "Kegiatan dipublish dan sudah terlihat publik.") : result;
}

export async function setEventStatusAction(id: string, status: Exclude<EventStatus, "published">): Promise<ActionResult> {
  if (!(await assertAdmin())) return forbidden();
  const result = await backend().adminSetEventStatus(id, status);
  if (result.ok) invalidate("events", "stats");
  const messages = {
    draft: "Kegiatan dikembalikan ke draft.",
    selesai: "Kegiatan ditandai selesai.",
    dibatalkan: "Kegiatan dibatalkan. Data pendaftar tetap tersimpan.",
  };
  return result.ok ? ok(undefined, messages[status]) : result;
}

export async function deleteEventAction(id: string): Promise<ActionResult> {
  if (!(await assertAdmin())) return forbidden();
  const result = await backend().adminDeleteEvent(id);
  if (result.ok) invalidate("events", "stats");
  return result;
}

/** Salin kegiatan untuk minggu berikutnya (+7 hari), selalu sebagai draft. */
export async function duplicateEventAction(id: string): Promise<ActionResult<{ id: string }>> {
  if (!(await assertAdmin())) return forbidden();
  const source = await backend().adminGetEvent(id);
  if (!source) return fail("Kegiatan tidak ditemukan.", "not_found");

  const plusWeek = (iso: string) => new Date(new Date(iso).getTime() + 7 * 86_400_000).toISOString();
  const startsAt = plusWeek(source.starts_at);
  const slug = await uniqueSlug("events", `${slugify(source.title)}-${toWibParts(startsAt).date}`);
  const result = await backend().adminCreateEvent(slug, {
    title: source.title,
    category_id: source.category_id,
    type: source.type,
    description: source.description,
    cover_url: source.cover_url,
    starts_at: startsAt,
    ends_at: plusWeek(source.ends_at),
    location: source.location,
    maps_url: source.maps_url,
    pic_name: source.pic_name,
    quota: source.quota,
    registration_deadline: plusWeek(source.registration_deadline),
    price_type: source.price_type,
    price_amount: source.price_amount,
    is_featured: source.is_featured,
  });
  if (result.ok) invalidate();
  return result.ok ? ok(result.data, "Salinan untuk minggu depan dibuat sebagai draft.") : result;
}

// ------------------------------------------------------------------ kategori
export async function saveCategoryAction(id: string | null, values: unknown): Promise<ActionResult<{ id: string }>> {
  if (!(await assertAdmin())) return forbidden();
  const parsed = categoryFormSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  const all = await backend().adminListCategories();
  const existing = id ? all.find((c) => c.id === id) : null;
  if (id && !existing) return fail("Kategori tidak ditemukan.", "not_found");

  // Slug, warna, dan urutan diatur otomatis (tidak perlu diisi admin).
  const palette = ["#F26F21", "#06415F", "#6CB33F", "#135A80", "#DC5F15", "#3B7C9F", "#8A5A44", "#B4480C"];
  const result = await backend().adminSaveCategory(id, {
    name: v.name,
    description: v.description || null,
    image_url: v.image_url,
    is_active: v.is_active,
    slug: existing?.slug ?? (await uniqueSlug("categories", slugify(v.name))),
    color: existing?.color ?? palette[all.length % palette.length],
    sort_order: existing?.sort_order ?? all.length + 1,
    schedule_note: existing?.schedule_note ?? null,
  });
  if (result.ok) invalidate("categories", "events", "stats");
  return result;
}

export async function toggleCategoryAction(id: string, active: boolean): Promise<ActionResult> {
  if (!(await assertAdmin())) return forbidden();
  const category = (await backend().adminListCategories()).find((c) => c.id === id);
  if (!category) return fail("Kategori tidak ditemukan.", "not_found");
  const { id: _id, created_at: _c, updated_at: _u, event_count: _e, ...rest } = category;
  const result = await backend().adminSaveCategory(id, { ...rest, is_active: active });
  if (result.ok) invalidate("categories", "events", "stats");
  return result.ok ? ok(undefined, active ? "Kategori diaktifkan." : "Kategori dinonaktifkan dan disembunyikan dari landing page.") : result;
}

// ------------------------------------------------------------------ peserta & anggota
export async function setAttendanceAction(registrationId: string, attended: boolean | null): Promise<ActionResult> {
  if (!(await assertAdmin())) return forbidden();
  const result = await backend().adminSetAttendance(registrationId, attended);
  if (result.ok) invalidate();
  return result;
}

export async function setRoleAction(userId: string, role: UserRole): Promise<ActionResult> {
  if (!(await assertAdmin())) return forbidden();
  const result = await backend().adminSetRole(userId, role);
  if (result.ok) invalidate();
  return result;
}

// ------------------------------------------------------------------ pengumuman
export async function saveAnnouncementAction(id: string | null, values: unknown): Promise<ActionResult> {
  if (!(await assertAdmin())) return forbidden();
  const parsed = announcementFormSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  const result = await backend().adminSaveAnnouncement(id, {
    title: v.title,
    body: v.body,
    publish_at: fromWibParts(v.publish_date, v.publish_time),
  });
  if (result.ok) invalidate();
  return result;
}

export async function deleteAnnouncementAction(id: string): Promise<ActionResult> {
  if (!(await assertAdmin())) return forbidden();
  const result = await backend().adminDeleteAnnouncement(id);
  if (result.ok) invalidate();
  return result;
}
