"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/config/site";

type LogoProps = {
  className?: string;
  /** "light" untuk latar gelap (footer). */
  tone?: "dark" | "light";
  href?: string;
};

/**
 * Logo komunitas. Memakai public/logo.png kalau ada; kalau belum ada,
 * tampil monogram "YM" supaya header tetap rapi.
 */
export function Logo({ className, tone = "dark", href = "/" }: LogoProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const light = tone === "light";

  return (
    <Link
      href={href}
      className={cn("group inline-flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50", className)}
      aria-label={`${siteConfig.name}, beranda`}
    >
      {imageFailed ? (
        <span
          aria-hidden="true"
          className={cn(
            "relative grid size-10 shrink-0 place-items-center rounded-xl text-sm font-extrabold tracking-tight",
            light ? "bg-white text-navy-600" : "bg-navy-600 text-white",
          )}
        >
          YM
          <span
            className={cn(
              "absolute -right-0.5 -bottom-0.5 size-3 rounded-full bg-cta ring-2",
              light ? "ring-navy-900" : "ring-white",
            )}
          />
        </span>
      ) : (
        <Image
          src={siteConfig.logo}
          alt=""
          width={40}
          height={40}
          priority
          className="size-10 shrink-0 rounded-xl object-contain"
          onError={() => setImageFailed(true)}
        />
      )}
      <span className="flex flex-col leading-none">
        <span className={cn("text-[15px] font-extrabold tracking-tight", light ? "text-white" : "text-navy-600")}>
          Yuk Main
        </span>
        <span className={cn("mt-0.5 text-xs font-semibold tracking-wide", light ? "text-navy-200" : "text-cta")}>
          Indralaya
        </span>
      </span>
    </Link>
  );
}
