import type { Category, EventRow } from "@/types/database";

export type CategorySummary = Pick<Category, "id" | "name" | "slug" | "color" | "description" | "image_url">;

/** Kegiatan + ringkasan kategorinya (kategori bisa null kalau sudah dinonaktifkan). */
export type PublicEvent = EventRow & { category: CategorySummary | null };

export type CommunityStats = {
  memberCount: number;
  eventsHeld: number;
  activeCategories: number;
};
