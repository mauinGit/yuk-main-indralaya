import "server-only";
import type { Announcement, Category, EventRow, Profile, Registration } from "@/types/database";
import { demoCategories, getDemoEvents } from "@/lib/data/demo";
import { fromWibParts, toWibParts } from "@/lib/datetime";

/**
 * Database tiruan di memori untuk MODE CONTOH (tanpa Supabase).
 * Disimpan di globalThis supaya bertahan selama server dev menyala.
 * Semua perubahan hilang saat server direstart.
 */

export type DemoUser = Profile & { password: string };

export type DemoDb = {
  users: DemoUser[];
  categories: Category[];
  events: EventRow[];
  registrations: Registration[];
  announcements: Announcement[];
};

/** Akun untuk dicoba. Password sengaja sederhana — hanya untuk mode contoh. */
export const DEMO_ACCOUNTS = {
  admin: { email: "admin@yukmain.id", password: "admin123" },
  member: { email: "anggota@yukmain.id", password: "anggota123" },
} as const;

const firstNames = [
  "Ayu", "Bima", "Citra", "Dimas", "Eka", "Fajar", "Gita", "Hana", "Indra", "Joko", "Kirana", "Lutfi",
  "Maya", "Nanda", "Oki", "Putri", "Raka", "Salsa", "Tegar", "Umi", "Vina", "Wulan", "Yoga", "Zahra",
];
const lastNames = ["Pratama", "Lestari", "Saputra", "Wijaya", "Anggraini", "Nugroho", "Permata", "Ramadhan"];
const domiciles = ["Indralaya", "Indralaya Utara", "Palembang", "Timbangan", "Tanjung Raja", "Ogan Ilir"];

function isoDaysAgo(days: number, hour = 10) {
  const d = new Date(Date.now() - days * 86_400_000);
  return fromWibParts(toWibParts(d).date, `${String(hour).padStart(2, "0")}:00`);
}

function seed(): DemoDb {
  const created = isoDaysAgo(60);
  const users: DemoUser[] = [
    {
      id: "b0000000-0000-4000-8000-000000000001",
      full_name: "Admin Yuk Main",
      email: DEMO_ACCOUNTS.admin.email,
      password: DEMO_ACCOUNTS.admin.password,
      whatsapp: "6281200000001",
      domicile: "Indralaya",
      role: "admin",
      consent_at: created,
      created_at: created,
      updated_at: created,
    },
    {
      id: "b0000000-0000-4000-8000-000000000002",
      full_name: "Rina Maharani",
      email: DEMO_ACCOUNTS.member.email,
      password: DEMO_ACCOUNTS.member.password,
      whatsapp: "6281200000002",
      domicile: "Indralaya Utara",
      role: "member",
      consent_at: isoDaysAgo(30),
      created_at: isoDaysAgo(30),
      updated_at: isoDaysAgo(30),
    },
  ];
  firstNames.forEach((first, i) => {
    const joined = isoDaysAgo(55 - i * 2, 9 + (i % 10));
    users.push({
      id: `b0000000-0000-4000-8000-${String(i + 10).padStart(12, "0")}`,
      full_name: `${first} ${lastNames[i % lastNames.length]}`,
      email: `${first.toLowerCase()}@contoh.id`,
      password: "demo1234",
      whatsapp: `62812${String(30000000 + i * 1371).padStart(8, "0")}`,
      domicile: domiciles[i % domiciles.length],
      role: "member",
      consent_at: joined,
      created_at: joined,
      updated_at: joined,
    });
  });

  const categories = demoCategories.map((c) => ({ ...c }));
  const demoEvents = getDemoEvents();
  const keyOf = new Map(demoEvents.map((e) => [e.id, e.demoKey]));
  const events: EventRow[] = demoEvents.map(({ category: _category, demoKey: _key, ...e }) => ({
    ...e,
    published_by: e.status === "draft" ? null : users[0].id,
    created_by: users[0].id,
  }));

  // Pendaftaran contoh.
  const targets: Record<string, number> = { painting: 14, memanah: 10, merajut: 10, "painting-2": 4, "english-past": 18 };
  const registrations: Registration[] = [];
  const rina = users[1];
  const others = users.slice(2);
  let counter = 0;
  for (const event of events) {
    const key = keyOf.get(event.id)!;
    if (!targets[key]) continue;
    const isPast = event.status === "selesai";
    const list: DemoUser[] = [];
    // Rina ikut Painting (akan datang) dan English Club (riwayat).
    if (key === "painting" || key === "english-past") list.push(rina);
    const offset = (key.length * 3) % others.length;
    for (let i = 0; list.length < targets[key]; i++) list.push(others[(offset + i) % others.length]);
    list.forEach((u, i) => {
      counter++;
      // Waktu daftar selalu sebelum hari ini dan sebelum kegiatan dimulai.
      const base = Math.min(new Date(event.starts_at).getTime() - 86_400_000, Date.now() - 3_600_000);
      const at = new Date(base - i * 7 * 3_600_000).toISOString();
      registrations.push({
        id: `d0000000-0000-4000-8000-${String(counter).padStart(12, "0")}`,
        event_id: event.id,
        user_id: u.id,
        status: "registered",
        attended: isPast ? i % 6 !== 5 : null,
        registered_at: at,
        cancelled_at: null,
        created_at: at,
      });
    });
    event.registered_count = list.length;
  }
  // Satu pendaftaran yang dibatalkan, supaya status "dibatalkan" terlihat di admin.
  const memanah = events.find((e) => keyOf.get(e.id) === "memanah")!;
  const canceller = others[others.length - 1];
  registrations.push({
    id: "d0000000-0000-4000-8000-000000009999",
    event_id: memanah.id,
    user_id: canceller.id,
    status: "cancelled",
    attended: null,
    registered_at: isoDaysAgo(3),
    cancelled_at: isoDaysAgo(2),
    created_at: isoDaysAgo(3),
  });

  const announcements: Announcement[] = [
    {
      id: "a0000000-0000-4000-8000-000000000001",
      title: "Selamat datang di website Yuk Main Indralaya!",
      body: "Mulai sekarang pendaftaran semua kegiatan cukup lewat website ini. Kalau ada kendala, kabari pengurus lewat WhatsApp, ya.",
      publish_at: isoDaysAgo(5),
      created_by: users[0].id,
      created_at: isoDaysAgo(5),
      updated_at: isoDaysAgo(5),
    },
    {
      id: "a0000000-0000-4000-8000-000000000002",
      title: "Jadwal Desember sudah dibuka!",
      body: "Painting, Memanah, dan Merajut sudah bisa didaftari. Kuota terbatas, jadi daftar lebih awal, ya.",
      publish_at: isoDaysAgo(1),
      created_by: users[0].id,
      created_at: isoDaysAgo(1),
      updated_at: isoDaysAgo(1),
    },
    {
      id: "a0000000-0000-4000-8000-000000000003",
      title: "Jadwal libur Natal & Tahun Baru",
      body: "Pengumuman terjadwal: hanya terlihat oleh admin sampai tanggal tayang.",
      publish_at: new Date(Date.now() + 10 * 86_400_000).toISOString(),
      created_by: users[0].id,
      created_at: isoDaysAgo(0),
      updated_at: isoDaysAgo(0),
    },
  ];

  return { users, categories, events, registrations, announcements };
}

const globalForDemo = globalThis as unknown as { __ymiDemoDb?: DemoDb };

export function demoDb(): DemoDb {
  globalForDemo.__ymiDemoDb ??= seed();
  return globalForDemo.__ymiDemoDb;
}
