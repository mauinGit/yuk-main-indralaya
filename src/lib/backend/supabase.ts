import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import type { CommunityStats, PublicEvent } from "@/lib/data/types";
import type { Announcement, Category, Profile } from "@/types/database";
import { friendlyAuthError, friendlyDbError } from "./errors";
import {
  fail,
  ok,
  type AdminCategory,
  type AdminOverview,
  type Backend,
  type MemberRow,
  type MyRegistration,
  type Participant,
  type RecentRegistration,
} from "./types";

const EVENT_SELECT = "*, category:categories(id, name, slug, color, description, image_url)";
const EVENT_SELECT_INNER = "*, category:categories!inner(id, name, slug, color, description, image_url)";
const nowIso = () => new Date().toISOString();

function must<T>(what: string, result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) {
    console.error(`[supabase] ${what}:`, result.error.message);
    throw new Error(`Gagal memuat ${what}.`);
  }
  return result.data as T;
}

async function currentUserId() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return { supabase, userId: (data?.claims?.sub as string | undefined) ?? null };
}

export const supabaseBackend: Backend = {
  // ------------------------------------------------------------------ publik
  async listEvents(filter) {
    let q = createPublicClient()
      .from("events")
      .select(filter.categorySlug ? EVENT_SELECT_INNER : EVENT_SELECT)
      .eq("status", "published")
      .order("starts_at")
      .limit(200);
    if (filter.featured) q = q.eq("is_featured", true);
    if (filter.upcoming) q = q.gt("starts_at", nowIso());
    if (filter.openOnly) q = q.gt("registration_deadline", nowIso());
    if (filter.categorySlug) q = q.eq("category.slug", filter.categorySlug);
    return must("kegiatan", await q) as unknown as PublicEvent[];
  },

  async getEventBySlug(slug) {
    const r = await createPublicClient()
      .from("events")
      .select(EVENT_SELECT)
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();
    return must("detail kegiatan", r) as unknown as PublicEvent | null;
  },

  async listActiveCategories() {
    const r = await createPublicClient()
      .from("categories")
      .select("*")
      .eq("is_active", true)
      .order("sort_order")
      .order("name");
    return must("kategori", r);
  },

  async communityStats(): Promise<CommunityStats> {
    const r = await createPublicClient().rpc("get_community_stats").single();
    const data = must("statistik", r);
    return {
      memberCount: Number(data.member_count),
      eventsHeld: Number(data.events_held),
      activeCategories: Number(data.active_categories),
    };
  },

  // ------------------------------------------------------------------ sesi
  async getSessionProfile() {
    const { supabase, userId } = await currentUserId();
    if (!userId) return null;
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name, role, email, whatsapp, domicile, consent_at")
      .eq("id", userId)
      .maybeSingle();
    return data;
  },

  async signIn(email, password) {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? friendlyAuthError(error) : ok();
  },

  async signUp(input, emailRedirectTo) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        emailRedirectTo,
        data: {
          full_name: input.full_name,
          whatsapp: input.whatsapp,
          domicile: input.domicile,
          consent: true,
        },
      },
    });
    if (error) return friendlyAuthError(error);
    return ok({ needsConfirmation: !data.session });
  },

  async signInWithGoogle(redirectTo) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo, queryParams: { prompt: "select_account" } },
    });
    if (error || !data.url) return error ? friendlyAuthError(error) : fail("Login Google belum aktif.", "oauth_unavailable");
    return ok({ url: data.url });
  },

  async signOut() {
    const supabase = await createClient();
    await supabase.auth.signOut();
  },

  async requestPasswordReset(email, redirectTo) {
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
    // Demi privasi, jangan beri tahu apakah email terdaftar.
    if (error && error.status === 429) return friendlyAuthError(error);
    return ok();
  },

  async updatePassword(password) {
    const supabase = await createClient();
    const { error } = await supabase.auth.updateUser({ password });
    return error ? friendlyAuthError(error) : ok();
  },

  // ------------------------------------------------------------------ anggota
  async registerForEvent(eventId) {
    const supabase = await createClient();
    const { error } = await supabase.rpc("register_for_event", { p_event_id: eventId });
    return error ? friendlyDbError(error) : ok(undefined, "Kamu terdaftar! Sampai jumpa di lokasi.");
  },

  async cancelRegistration(eventId) {
    const supabase = await createClient();
    const { error } = await supabase.rpc("cancel_registration", { p_event_id: eventId });
    return error ? friendlyDbError(error) : ok(undefined, "Pendaftaran dibatalkan. Kursimu sudah dilepas.");
  },

  async listMyRegistrations() {
    const { supabase, userId } = await currentUserId();
    if (!userId) return [];
    const r = await supabase
      .from("registrations")
      .select(`*, event:events(${EVENT_SELECT})`)
      .eq("user_id", userId)
      .order("registered_at", { ascending: false });
    return (must("kegiatan saya", r) as unknown as MyRegistration[]).filter((x) => x.event);
  },

  async updateMyProfile(input) {
    const { supabase, userId } = await currentUserId();
    if (!userId) return fail("Silakan masuk dulu.", "not_authenticated");
    const { error } = await supabase.from("profiles").update(input).eq("id", userId);
    return error ? friendlyDbError(error) : ok(undefined, "Profil tersimpan.");
  },

  async giveConsent() {
    const supabase = await createClient();
    const { error } = await supabase.rpc("give_consent");
    return error ? friendlyDbError(error) : ok();
  },

  async listVisibleAnnouncements() {
    const supabase = await createClient();
    const r = await supabase
      .from("announcements")
      .select("*")
      .lte("publish_at", nowIso())
      .order("publish_at", { ascending: false })
      .limit(5);
    return must("pengumuman", r);
  },

  // ------------------------------------------------------------------ admin
  async adminOverview(): Promise<AdminOverview> {
    const supabase = await createClient();
    const now = nowIso();
    const [members, upcomingCount, categoryCount, upcoming, recent] = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("events").select("id", { count: "exact", head: true }).eq("status", "published").gt("starts_at", now),
      supabase.from("categories").select("id", { count: "exact", head: true }).eq("is_active", true),
      supabase.from("events").select(EVENT_SELECT).eq("status", "published").gt("starts_at", now).order("starts_at").limit(5),
      supabase
        .from("registrations")
        .select("*, profile:profiles(id, full_name), event:events(id, title, slug, starts_at)")
        .eq("status", "registered")
        .order("registered_at", { ascending: false })
        .limit(8),
    ]);
    return {
      memberCount: members.count ?? 0,
      upcomingCount: upcomingCount.count ?? 0,
      categoryCount: categoryCount.count ?? 0,
      upcoming: must("kegiatan", upcoming) as unknown as PublicEvent[],
      recent: must("pendaftar terbaru", recent) as unknown as RecentRegistration[],
    };
  },

  async adminListEvents() {
    const supabase = await createClient();
    const r = await supabase.from("events").select(EVENT_SELECT).order("starts_at", { ascending: false }).limit(500);
    return must("kegiatan", r) as unknown as PublicEvent[];
  },

  async adminGetEvent(id) {
    const supabase = await createClient();
    const r = await supabase.from("events").select(EVENT_SELECT).eq("id", id).maybeSingle();
    return must("kegiatan", r) as unknown as PublicEvent | null;
  },

  async adminCreateEvent(slug, input) {
    const supabase = await createClient();
    const { data, error } = await supabase.from("events").insert({ ...input, slug }).select("id").single();
    return error ? friendlyDbError(error) : ok({ id: data.id }, "Kegiatan tersimpan sebagai draft.");
  },

  async adminUpdateEvent(id, input) {
    const supabase = await createClient();
    const { error } = await supabase.from("events").update(input).eq("id", id);
    return error ? friendlyDbError(error) : ok(undefined, "Perubahan tersimpan.");
  },

  async adminSetEventStatus(id, status, tutorConfirmed) {
    const supabase = await createClient();
    const patch = tutorConfirmed === undefined ? { status } : { status, tutor_confirmed: tutorConfirmed };
    const { error } = await supabase.from("events").update(patch).eq("id", id);
    return error ? friendlyDbError(error) : ok();
  },

  async adminDeleteEvent(id) {
    const supabase = await createClient();
    const { error } = await supabase.from("events").delete().eq("id", id);
    if (error?.code === "23503") {
      return fail("Kegiatan ini sudah punya pendaftar, jadi tidak bisa dihapus. Batalkan saja kegiatannya.", "has_registrations");
    }
    return error ? friendlyDbError(error) : ok(undefined, "Kegiatan dihapus.");
  },

  async adminListCategories() {
    const supabase = await createClient();
    const [cats, events] = await Promise.all([
      supabase.from("categories").select("*").order("sort_order").order("name"),
      supabase.from("events").select("category_id"),
    ]);
    const counts = new Map<string, number>();
    for (const e of must("kegiatan", events)) counts.set(e.category_id, (counts.get(e.category_id) ?? 0) + 1);
    return must("kategori", cats).map((c) => ({ ...c, event_count: counts.get(c.id) ?? 0 })) as AdminCategory[];
  },

  async adminSaveCategory(id, input) {
    const supabase = await createClient();
    if (id) {
      const { error } = await supabase.from("categories").update(input).eq("id", id);
      return error ? friendlyDbError(error) : ok({ id }, "Kategori tersimpan.");
    }
    const { data, error } = await supabase.from("categories").insert(input).select("id").single();
    return error ? friendlyDbError(error) : ok({ id: data.id }, "Kategori dibuat.");
  },

  async adminListParticipants(eventId) {
    const supabase = await createClient();
    const r = await supabase
      .from("registrations")
      .select("*, profile:profiles(id, full_name, email, whatsapp, domicile)")
      .eq("event_id", eventId)
      .order("registered_at");
    return must("peserta", r) as unknown as Participant[];
  },

  async adminSetAttendance(registrationId, attended) {
    const supabase = await createClient();
    const { error } = await supabase.from("registrations").update({ attended }).eq("id", registrationId);
    return error ? friendlyDbError(error) : ok();
  },

  async adminListMembers(query) {
    const supabase = await createClient();
    let q = supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(500);
    const term = (query ?? "").replace(/[,()%*\\]/g, " ").trim();
    if (term) q = q.or(`full_name.ilike.%${term}%,email.ilike.%${term}%,whatsapp.ilike.%${term}%,domicile.ilike.%${term}%`);
    const [profiles, regs] = await Promise.all([
      q,
      supabase.from("registrations").select("user_id, status, attended"),
    ]);
    const stats = new Map<string, { r: number; a: number }>();
    for (const reg of must("pendaftaran", regs)) {
      const s = stats.get(reg.user_id) ?? { r: 0, a: 0 };
      if (reg.status === "registered") s.r++;
      if (reg.attended) s.a++;
      stats.set(reg.user_id, s);
    }
    return (must("anggota", profiles) as Profile[]).map((p) => ({
      ...p,
      registration_count: stats.get(p.id)?.r ?? 0,
      attended_count: stats.get(p.id)?.a ?? 0,
    })) as MemberRow[];
  },

  async adminGetMember(id) {
    const supabase = await createClient();
    const [profile, regs] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
      supabase
        .from("registrations")
        .select(`*, event:events(${EVENT_SELECT})`)
        .eq("user_id", id)
        .order("registered_at", { ascending: false }),
    ]);
    const p = must("anggota", profile);
    if (!p) return null;
    return { profile: p, registrations: must("riwayat", regs) as unknown as MyRegistration[] };
  },

  async adminSetRole(userId, role) {
    const supabase = await createClient();
    const { error } = await supabase.rpc("set_member_role", { p_user_id: userId, p_role: role });
    return error ? friendlyDbError(error) : ok(undefined, role === "admin" ? "Anggota dijadikan admin." : "Role diubah menjadi anggota.");
  },

  async adminListAnnouncements() {
    const supabase = await createClient();
    const r = await supabase.from("announcements").select("*").order("publish_at", { ascending: false });
    return must("pengumuman", r) as Announcement[];
  },

  async adminSaveAnnouncement(id, input) {
    const supabase = await createClient();
    const { error } = id
      ? await supabase.from("announcements").update(input).eq("id", id)
      : await supabase.from("announcements").insert(input);
    return error ? friendlyDbError(error) : ok(undefined, "Pengumuman tersimpan.");
  },

  async adminDeleteAnnouncement(id) {
    const supabase = await createClient();
    const { error } = await supabase.from("announcements").delete().eq("id", id);
    return error ? friendlyDbError(error) : ok(undefined, "Pengumuman dihapus.");
  },

  async slugExists(table, slug) {
    const supabase = await createClient();
    const { count } = await supabase.from(table).select("id", { count: "exact", head: true }).eq("slug", slug);
    return (count ?? 0) > 0;
  },
};

export type { Category };
