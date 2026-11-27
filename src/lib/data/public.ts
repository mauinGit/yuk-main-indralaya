import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { backend } from "@/lib/backend";
import type { Category } from "@/types/database";
import type { CommunityStats, PublicEvent } from "./types";

/**
 * Data publik (tanpa login). Semua fungsi di-cache bersama untuk semua pengunjung
 * dan disegarkan lewat tag "events" / "categories" / "stats" setiap kali ada
 * perubahan dari admin atau pendaftaran (lihat src/actions).
 */

export const CACHE_TAGS = {
  events: "events",
  categories: "categories",
  stats: "stats",
} as const;

/** Kegiatan untuk hero carousel: published, ditandai carousel, belum lewat. */
export async function getFeaturedEvents(): Promise<PublicEvent[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.events);
  return (await backend().listEvents({ featured: true, upcoming: true })).slice(0, 8);
}

/** Kategori aktif (untuk filter & landing page). */
export async function getActiveCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.categories);
  return backend().listActiveCategories();
}

/** Semua kegiatan published yang akan datang, opsional per kategori. */
export async function getUpcomingEvents(categorySlug?: string): Promise<PublicEvent[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.events);
  return backend().listEvents({ upcoming: true, categorySlug });
}

/** Detail kegiatan published berdasarkan slug. */
export async function getEventBySlug(slug: string): Promise<PublicEvent | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.events);
  return backend().getEventBySlug(slug);
}

/** Angka komunitas untuk landing page. */
export async function getCommunityStats(): Promise<CommunityStats> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.stats);
  return backend().communityStats();
}
