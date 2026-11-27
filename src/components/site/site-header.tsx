import Link from "next/link";
import { Suspense } from "react";
import { navLinks } from "@/config/site";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { NavAuth, NavAuthSkeleton } from "./nav-auth";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="container-page flex h-16 items-center gap-3">
        <Logo />
        <nav className="ml-6 hidden items-center gap-1 md:flex" aria-label="Utama">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-foreground/75 transition-colors hover:bg-navy-50 hover:text-navy-600"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <Suspense fallback={<NavAuthSkeleton />}>
            <NavAuth />
          </Suspense>
          <MobileNav
            auth={
              <Suspense fallback={<NavAuthSkeleton />}>
                <NavAuth variant="sheet" />
              </Suspense>
            }
          />
        </div>
      </div>
    </header>
  );
}
