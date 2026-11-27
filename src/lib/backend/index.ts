import "server-only";
import { isDemoMode } from "@/lib/supabase/env";
import { demoBackend } from "./demo";
import { supabaseBackend } from "./supabase";
import type { Backend } from "./types";

/** Supabase kalau .env.local terisi; selain itu mode contoh (data di memori). */
export function backend(): Backend {
  return isDemoMode() ? demoBackend : supabaseBackend;
}

export type * from "./types";
