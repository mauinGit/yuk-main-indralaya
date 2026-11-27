import "server-only";
import type { Category, EventRow } from "@/types/database";
import { fromWibParts, toWibParts } from "@/lib/datetime";
import type { PublicEvent } from "./types";

/**
 * DATA CONTOH — hanya dipakai kalau Supabase belum dikonfigurasi.
 * Isinya sama dengan supabase/seed.sql, dengan tanggal relatif dari hari ini.
 * Info kegiatan (nama, deskripsi, foto) diambil dari kategori; sesi hanya
 * menyimpan waktu, tempat, kuota, dan biaya.
 */

const ts = "2026-11-01T00:00:00+07:00";

export const demoCategories: Category[] = [
  {
    id: "c0000000-0000-4000-8000-000000000001",
    name: "Painting Art",
    slug: "painting-art",
    description:
      "Melukis santai dengan akrilik dan cat air. Cocok untuk pemula, alat dan bahan disediakan, kamu tinggal datang dan berkarya.",
    image_url: "/placeholders/painting-art.svg",
    schedule_note: null,
    color: "#F26F21",
    is_active: true,
    sort_order: 1,
    created_at: ts,
    updated_at: ts,
  },
  {
    id: "c0000000-0000-4000-8000-000000000002",
    name: "Memanah",
    slug: "memanah",
    description:
      "Latihan memanah dengan pendamping berpengalaman. Belajar posisi, teknik tarik, dan fokus, dengan busur latihan yang aman.",
    image_url: "/placeholders/memanah.svg",
    schedule_note: null,
    color: "#06415F",
    is_active: true,
    sort_order: 2,
    created_at: ts,
    updated_at: ts,
  },
  {
    id: "c0000000-0000-4000-8000-000000000003",
    name: "Merajut",
    slug: "merajut",
    description:
      "Merajut dan merenda bareng sambil ngobrol. Dari teknik dasar sampai membuat gantungan kunci dan tas kecil.",
    image_url: "/placeholders/merajut.svg",
    schedule_note: null,
    color: "#6CB33F",
    is_active: true,
    sort_order: 3,
    created_at: ts,
    updated_at: ts,
  },
  {
    id: "c0000000-0000-4000-8000-000000000004",
    name: "English Club",
    slug: "english-club",
    description:
      "Latihan ngobrol bahasa Inggris dengan suasana santai: games, diskusi topik ringan, dan simulasi percakapan sehari-hari.",
    image_url: "/placeholders/english-club.svg",
    schedule_note: null,
    color: "#135A80",
    is_active: true,
    sort_order: 4,
    created_at: ts,
    updated_at: ts,
  },
];

function addDays(date: string, days: number) {
  const d = new Date(`${date}T12:00:00+07:00`);
  d.setUTCDate(d.getUTCDate() + days);
  return toWibParts(d).date;
}

/** Sabtu terdekat yang minimal 2 hari lagi (sama dengan logika seed.sql). */
export function demoNextSaturday(now: Date = new Date()) {
  const today = toWibParts(now).date;
  const dow = new Date(`${today}T12:00:00+07:00`).getUTCDay(); // 0 = Minggu
  let diff = (6 - dow + 7) % 7;
  if (diff < 2) diff += 7;
  return addDays(today, diff);
}

type DemoSpec = {
  key: string;
  categoryIndex: number;
  day: number; // selisih hari dari Sabtu acuan
  start: string;
  end: string;
  deadlineDay: number;
  deadlineTime: string;
  location: string;
  pic: string;
  quota: number;
  price: EventRow["price_type"];
  amount: number | null;
  status: EventRow["status"];
};

const specs: DemoSpec[] = [
  { key: "painting", categoryIndex: 0, day: 0, start: "08:00", end: "11:00", deadlineDay: -1, deadlineTime: "23:59", location: "Pendopo Taman Kota Indralaya (lokasi contoh)", pic: "Kak Rani", quota: 20, price: "nominal", amount: 35000, status: "published" },
  { key: "memanah", categoryIndex: 1, day: 1, start: "07:00", end: "09:30", deadlineDay: 0, deadlineTime: "20:00", location: "Lapangan Olahraga Indralaya (lokasi contoh)", pic: "Kak Fajar", quota: 12, price: "nominal", amount: 25000, status: "published" },
  { key: "merajut", categoryIndex: 2, day: 0, start: "13:30", end: "15:30", deadlineDay: -1, deadlineTime: "23:59", location: "Kafe Baca Indralaya (lokasi contoh)", pic: "Kak Laras", quota: 10, price: "donasi", amount: null, status: "published" },
  { key: "painting-2", categoryIndex: 0, day: 7, start: "08:00", end: "11:00", deadlineDay: 6, deadlineTime: "23:59", location: "Pendopo Taman Kota Indralaya (lokasi contoh)", pic: "Kak Rani", quota: 20, price: "nominal", amount: 35000, status: "published" },
  { key: "english-draft", categoryIndex: 3, day: 7, start: "09:00", end: "11:00", deadlineDay: 6, deadlineTime: "23:59", location: "Perpustakaan Daerah Indralaya (lokasi contoh)", pic: "Kak Dimas", quota: 25, price: "gratis", amount: null, status: "draft" },
  { key: "english-past", categoryIndex: 3, day: -14, start: "09:00", end: "11:00", deadlineDay: -15, deadlineTime: "23:59", location: "Perpustakaan Daerah Indralaya (lokasi contoh)", pic: "Kak Dimas", quota: 25, price: "gratis", amount: null, status: "selesai" },
];

export function getDemoEvents(now = new Date()): (PublicEvent & { demoKey: string })[] {
  const sat = demoNextSaturday(now);
  return specs.map((s, i) => {
    const date = addDays(sat, s.day);
    const category = demoCategories[s.categoryIndex];
    return {
      demoKey: s.key,
      id: `e0000000-0000-4000-8000-00000000000${i + 1}`,
      slug: `${category.slug}-${date}`,
      title: category.name,
      category_id: category.id,
      type: "rutin",
      description: "",
      cover_url: null,
      starts_at: fromWibParts(date, s.start),
      ends_at: fromWibParts(date, s.end),
      location: s.location,
      maps_url: "https://maps.google.com/?q=Indralaya",
      pic_name: s.pic,
      quota: s.quota,
      registered_count: 0,
      registration_deadline: fromWibParts(addDays(sat, s.deadlineDay), s.deadlineTime),
      price_type: s.price,
      price_amount: s.amount,
      is_featured: false,
      status: s.status,
      tutor_confirmed: s.status !== "draft",
      published_by: null,
      published_at: s.status === "draft" ? null : ts,
      created_by: null,
      created_at: ts,
      updated_at: ts,
      category: {
        id: category.id,
        name: category.name,
        slug: category.slug,
        color: category.color,
        description: category.description,
        image_url: category.image_url,
      },
    };
  });
}
