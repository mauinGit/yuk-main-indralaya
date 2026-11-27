import { z } from "zod";

const dateRule = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pilih tanggal.");
const timeRule = z.string().regex(/^\d{2}:\d{2}$/, "Isi jam.");
const optionalUrl = z
  .string()
  .trim()
  .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "Tautan harus diawali http:// atau https://");

export const eventFormSchema = z
  .object({
    /** id kategori. Nama, deskripsi, dan foto kegiatan diambil dari kategori. */
    category: z.string().min(1, "Pilih kegiatan."),
    date: dateRule,
    start_time: timeRule,
    end_time: timeRule,
    location: z.string().trim().min(2, "Isi lokasi kegiatan.").max(200),
    maps_url: optionalUrl,
    pic_name: z.string().trim().min(2, "Isi nama tutor/PIC.").max(100),
    quota: z.number({ error: "Isi kuota." }).int("Kuota harus bilangan bulat.").min(1, "Kuota minimal 1.").max(1000, "Kuota maksimal 1000."),
    deadline_date: dateRule,
    deadline_time: timeRule,
    price_type: z.enum(["gratis", "nominal", "donasi"]),
    price_amount: z.number().int().min(0).nullable(),
  })
  .superRefine((v, ctx) => {
    if (v.end_time <= v.start_time)
      ctx.addIssue({ code: "custom", path: ["end_time"], message: "Jam selesai harus setelah jam mulai." });
    const deadline = `${v.deadline_date}T${v.deadline_time}`;
    const start = `${v.date}T${v.start_time}`;
    if (deadline > start)
      ctx.addIssue({ code: "custom", path: ["deadline_date"], message: "Batas daftar harus sebelum kegiatan dimulai." });
    if (v.price_type === "nominal" && !(v.price_amount && v.price_amount > 0))
      ctx.addIssue({ code: "custom", path: ["price_amount"], message: "Isi nominal biaya." });
  });

export type EventFormValues = z.infer<typeof eventFormSchema>;

export const categoryFormSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(60, "Nama maksimal 60 karakter."),
  description: z.string().trim().max(500, "Deskripsi maksimal 500 karakter."),
  image_url: z.string().nullable(),
  is_active: z.boolean(),
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

export const announcementFormSchema = z.object({
  title: z.string().trim().min(3, "Judul minimal 3 karakter.").max(120),
  body: z.string().trim().min(1, "Isi pengumuman wajib diisi.").max(5000),
  publish_date: dateRule,
  publish_time: timeRule,
});

export type AnnouncementFormValues = z.infer<typeof announcementFormSchema>;
