import type {
  Announcement,
  Category,
  EventRow,
  EventStatus,
  Profile,
  Registration,
  UserRole,
} from "@/types/database";
import type { CommunityStats, PublicEvent } from "@/lib/data/types";

export type ActionResult<T = undefined> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: string; code?: string; fieldErrors?: Record<string, string> };

export const ok = <T = undefined>(data?: T, message?: string): ActionResult<T> => ({
  ok: true,
  data: data as T,
  message,
});
export const fail = (error: string, code?: string, fieldErrors?: Record<string, string>) =>
  ({ ok: false, error, code, fieldErrors }) as const;

export type SessionProfile = Pick<Profile, "id" | "full_name" | "role" | "email" | "whatsapp" | "domicile" | "consent_at">;

export type EventFilter = {
  featured?: boolean;
  /** Hanya yang belum mulai. */
  upcoming?: boolean;
  /** Hanya yang masih membuka pendaftaran (belum lewat batas daftar). */
  openOnly?: boolean;
  categorySlug?: string;
};

export type MyRegistration = Registration & { event: PublicEvent };

export type ParticipantProfile = Pick<Profile, "id" | "full_name" | "email" | "whatsapp" | "domicile">;
export type Participant = Registration & { profile: ParticipantProfile };

export type RecentRegistration = Registration & {
  profile: Pick<Profile, "id" | "full_name">;
  event: Pick<EventRow, "id" | "title" | "slug" | "starts_at">;
};

export type AdminOverview = {
  memberCount: number;
  upcomingCount: number;
  /** Jumlah jenis kegiatan (kategori aktif). */
  categoryCount: number;
  upcoming: PublicEvent[];
  recent: RecentRegistration[];
};

export type AdminCategory = Category & { event_count: number };

export type MemberRow = Profile & { registration_count: number; attended_count: number };

export type MemberDetail = { profile: Profile; registrations: MyRegistration[] };

export type EventWrite = Pick<
  EventRow,
  | "title"
  | "category_id"
  | "type"
  | "description"
  | "cover_url"
  | "starts_at"
  | "ends_at"
  | "location"
  | "maps_url"
  | "pic_name"
  | "quota"
  | "registration_deadline"
  | "price_type"
  | "price_amount"
  | "is_featured"
>;

export type CategoryWrite = Pick<
  Category,
  "name" | "slug" | "description" | "image_url" | "schedule_note" | "color" | "is_active" | "sort_order"
>;

export type ProfileWrite = Pick<Profile, "full_name" | "whatsapp" | "domicile">;

export type AnnouncementWrite = Pick<Announcement, "title" | "body" | "publish_at">;

export type SignUpInput = {
  full_name: string;
  email: string;
  whatsapp: string;
  domicile: string;
  password: string;
};

/** Kontrak yang sama untuk Supabase dan mode contoh. */
export interface Backend {
  // Publik
  listEvents(filter: EventFilter): Promise<PublicEvent[]>;
  getEventBySlug(slug: string): Promise<PublicEvent | null>;
  listActiveCategories(): Promise<Category[]>;
  communityStats(): Promise<CommunityStats>;

  // Sesi & akun
  getSessionProfile(): Promise<SessionProfile | null>;
  signIn(email: string, password: string): Promise<ActionResult>;
  signUp(input: SignUpInput, emailRedirectTo: string): Promise<ActionResult<{ needsConfirmation: boolean }>>;
  /** Mulai login Google; mengembalikan URL tujuan redirect. */
  signInWithGoogle(redirectTo: string): Promise<ActionResult<{ url: string }>>;
  signOut(): Promise<void>;
  requestPasswordReset(email: string, redirectTo: string): Promise<ActionResult>;
  updatePassword(password: string): Promise<ActionResult>;

  // Anggota
  registerForEvent(eventId: string): Promise<ActionResult>;
  cancelRegistration(eventId: string): Promise<ActionResult>;
  listMyRegistrations(): Promise<MyRegistration[]>;
  updateMyProfile(input: ProfileWrite): Promise<ActionResult>;
  /** Catat persetujuan pemakaian data (untuk akun dari Google). */
  giveConsent(): Promise<ActionResult>;
  listVisibleAnnouncements(): Promise<Announcement[]>;

  // Admin
  adminOverview(): Promise<AdminOverview>;
  adminListEvents(): Promise<PublicEvent[]>;
  adminGetEvent(id: string): Promise<PublicEvent | null>;
  adminCreateEvent(slug: string, input: EventWrite): Promise<ActionResult<{ id: string }>>;
  adminUpdateEvent(id: string, input: EventWrite): Promise<ActionResult>;
  adminSetEventStatus(id: string, status: EventStatus, tutorConfirmed?: boolean): Promise<ActionResult>;
  adminDeleteEvent(id: string): Promise<ActionResult>;
  adminListCategories(): Promise<AdminCategory[]>;
  adminSaveCategory(id: string | null, input: CategoryWrite): Promise<ActionResult<{ id: string }>>;
  adminListParticipants(eventId: string): Promise<Participant[]>;
  adminSetAttendance(registrationId: string, attended: boolean | null): Promise<ActionResult>;
  adminListMembers(query?: string): Promise<MemberRow[]>;
  adminGetMember(id: string): Promise<MemberDetail | null>;
  adminSetRole(userId: string, role: UserRole): Promise<ActionResult>;
  adminListAnnouncements(): Promise<Announcement[]>;
  adminSaveAnnouncement(id: string | null, input: AnnouncementWrite): Promise<ActionResult>;
  adminDeleteAnnouncement(id: string): Promise<ActionResult>;
  slugExists(table: "events" | "categories", slug: string): Promise<boolean>;
}
