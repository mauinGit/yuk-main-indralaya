import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/types/database";
import { isDemoMode, isSupabaseConfigured } from "@/lib/supabase/env";
import { DEMO_SESSION_COOKIE } from "@/lib/backend/constants";

/**
 * Proxy (dulu "middleware"):
 *  1. Menyegarkan sesi Supabase di setiap request.
 *  2. Redirect cepat: /dashboard & /admin wajib login, /admin wajib admin,
 *     halaman masuk/daftar dilewati kalau sudah login.
 * Pengecekan role yang sebenarnya tetap dilakukan lagi di server (layout & action).
 */

const PROTECTED = ["/dashboard", "/admin"];
const GUEST_ONLY = ["/masuk", "/daftar"];
const startsWithAny = (path: string, list: string[]) => list.some((p) => path === p || path.startsWith(`${p}/`));

function redirectTo(request: NextRequest, path: string, from?: NextResponse) {
  const response = NextResponse.redirect(new URL(path, request.url));
  from?.cookies.getAll().forEach((c) => response.cookies.set(c));
  return response;
}

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const loginUrl = `/masuk?next=${encodeURIComponent(path + request.nextUrl.search)}`;

  // ---------------------------------------------------------------- mode contoh
  if (!isSupabaseConfigured()) {
    if (!isDemoMode()) return NextResponse.next();
    // Cookie mode contoh tidak bisa divalidasi di sini (akun bisa hilang saat server
    // direstart), jadi halaman masuk/daftar tidak di-redirect agar tidak berputar.
    const loggedIn = Boolean(request.cookies.get(DEMO_SESSION_COOKIE)?.value);
    if (startsWithAny(path, PROTECTED) && !loggedIn) return redirectTo(request, loginUrl);
    return NextResponse.next();
  }

  // ---------------------------------------------------------------- Supabase
  let response = NextResponse.next({ request });
  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  // Jangan taruh kode lain di antara createServerClient dan getClaims.
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  if (startsWithAny(path, PROTECTED) && !userId) return redirectTo(request, loginUrl, response);
  if (startsWithAny(path, GUEST_ONLY) && userId) return redirectTo(request, "/dashboard", response);

  if (startsWithAny(path, ["/admin"]) && userId) {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
    if (profile?.role !== "admin") return redirectTo(request, "/dashboard", response);
  }

  return response;
}

export const config = {
  matcher: [
    // Lewati file statis & gambar.
    "/((?!_next/static|_next/image|favicon.ico|placeholders/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
