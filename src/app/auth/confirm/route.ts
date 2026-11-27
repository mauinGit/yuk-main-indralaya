import { type NextRequest, NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { safeNext } from "@/lib/validations/auth";

/**
 * Tujuan tautan dari email Supabase (konfirmasi daftar & reset password).
 * Mendukung dua format: ?code=... (PKCE) dan ?token_hash=...&type=...
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = safeNext(url.searchParams.get("next"), "/dashboard");
  const failUrl = new URL("/masuk?error=tautan", url.origin);

  if (!isSupabaseConfigured()) return NextResponse.redirect(new URL(next, url.origin));

  const supabase = await createClient();
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
      : { error: new Error("Tautan tidak lengkap") };

  return NextResponse.redirect(error ? failUrl : new URL(next, url.origin));
}
