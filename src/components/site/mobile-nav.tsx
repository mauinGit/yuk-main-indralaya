"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { navLinks, siteConfig } from "@/config/site";

/** Menu geser untuk layar kecil. `auth` = tombol akun dari server. */
export function MobileNav({ auth }: { auth: ReactNode }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden" aria-label="Buka menu">
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[85vw] max-w-sm gap-0 p-0">
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle className="text-left text-base text-navy-600">{siteConfig.name}</SheetTitle>
          <SheetDescription className="text-left">{siteConfig.tagline}</SheetDescription>
        </SheetHeader>
        <nav className="flex flex-col px-2 py-3" aria-label="Menu utama">
          {[{ href: "/", label: "Beranda" }, ...navLinks, { href: "/#faq", label: "FAQ" }].map((link) => (
            <SheetClose asChild key={link.href}>
              <Link
                href={link.href}
                className="flex items-center justify-between rounded-lg px-3 py-3 text-base font-medium text-foreground hover:bg-navy-50"
              >
                {link.label}
                <ChevronRight className="size-4 text-muted-foreground" />
              </Link>
            </SheetClose>
          ))}
        </nav>
        <SheetFooter className="mt-auto border-t px-5 py-5">{auth}</SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
