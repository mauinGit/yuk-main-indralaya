import "server-only";
import { refresh, updateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/data/public";

type Tag = keyof typeof CACHE_TAGS;

/** Segarkan cache publik yang terdampak lalu muat ulang tampilan di browser. Hanya dari Server Action. */
export function invalidate(...tags: Tag[]) {
  for (const tag of tags) updateTag(CACHE_TAGS[tag]);
  refresh();
}
