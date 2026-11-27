import Link from "next/link";
import { MapPin } from "lucide-react";
import { cacheLife } from "next/cache";
import { InstagramIcon, WhatsappIcon } from "@/components/icons";
import { siteConfig } from "@/config/site";
import { whatsappLink } from "@/lib/phone";
import { Logo } from "./logo";

async function CurrentYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

const columns = [
  {
    title: "Jelajahi",
    links: [
      { href: "/kegiatan", label: "Jadwal kegiatan" },
      { href: "/#tentang", label: "Tentang kami" },
      { href: "/#faq", label: "Pertanyaan umum" },
    ],
  },
  {
    title: "Akun",
    links: [
      { href: "/daftar", label: "Daftar akun" },
      { href: "/masuk", label: "Masuk" },
      { href: "/dashboard", label: "Dashboard" },
    ],
  },
];

export function SiteFooter() {
  const { contact } = siteConfig;
  return (
    <footer className="bg-navy-900 text-navy-100">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div className="space-y-4">
          <Logo tone="light" />
          <p className="max-w-xs text-sm leading-relaxed text-navy-200">{siteConfig.description}</p>
        </div>

        {columns.map((col) => (
          <div key={col.title}>
            <h2 className="text-sm font-semibold text-white">{col.title}</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {col.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-navy-200 transition-colors hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div>
          <h2 className="text-sm font-semibold text-white">Kontak</h2>
          <ul className="mt-4 space-y-3 text-sm">
            <li>
              <a
                href={whatsappLink(contact.whatsapp)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 text-navy-200 transition-colors hover:text-white"
              >
                <WhatsappIcon className="size-4 shrink-0" />
                {contact.whatsappLabel}
              </a>
            </li>
            <li>
              <a
                href={`https://instagram.com/${contact.instagram}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 text-navy-200 transition-colors hover:text-white"
              >
                <InstagramIcon className="size-4 shrink-0" />@{contact.instagram}
              </a>
            </li>
            <li className="flex items-start gap-2.5 text-navy-200">
              <MapPin className="mt-0.5 size-4 shrink-0" />
              {contact.area}
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-1 py-5 text-xs text-navy-300 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © <CurrentYear /> {siteConfig.name}. Dikelola oleh pengurus komunitas.
          </p>
          <p>Semua waktu dalam WIB (Asia/Jakarta).</p>
        </div>
      </div>
    </footer>
  );
}
