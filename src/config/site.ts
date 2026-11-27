/**
 * Konten statis website. Ubah di sini tanpa menyentuh komponen.
 * Nilai bertanda CONTOH masih placeholder — ganti dengan data asli komunitas.
 */
export const siteConfig = {
  name: "Yuk Main Indralaya",
  tagline: "Komunitas kegiatan akhir pekan",
  description:
    "Komunitas kegiatan akhir pekan di Indralaya: painting, memanah, merajut, English club, dan event seru lainnya. Lihat jadwal dan daftar dalam satu tempat.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  timeZone: "Asia/Jakarta",
  /** Logo komunitas (public/logo.png). */
  logo: "/logo.png",
  contact: {
    // CONTOH — ganti dengan nomor admin (format 62…, tanpa + dan spasi)
    whatsapp: "6281234567890",
    whatsappLabel: "0812-3456-7890",
    // CONTOH — ganti dengan username Instagram komunitas
    instagram: "yukmainindralaya",
    // CONTOH
    area: "Indralaya, Ogan Ilir, Sumatera Selatan",
  },
} as const;

export const navLinks = [
  { href: "/#tentang", label: "Tentang" },
  { href: "/kegiatan", label: "Kegiatan" },
] as const;

/** Bagian "Tentang komunitas" di landing page. CONTOH — sesuaikan. */
export const aboutContent = {
  eyebrow: "Tentang kami",
  title: "Ruang main dan belajar bareng di akhir pekan",
  paragraphs: [
    "Yuk Main Indralaya adalah komunitas yang mengajak warga Indralaya mengisi akhir pekan dengan kegiatan yang menyenangkan dan bermanfaat, tanpa harus jago lebih dulu.",
    "Kegiatan kami terbuka untuk mahasiswa, pekerja muda, dan siapa saja yang ingin mencoba hal baru sambil menambah teman. Setiap sesi didampingi tutor atau PIC yang sudah berpengalaman.",
  ],
} as const;

/** FAQ singkat di landing page. CONTOH — sesuaikan. */
export const faqs = [
  {
    q: "Bagaimana cara ikut kegiatan?",
    a: "Daftar akun sekali saja (nama, email, nomor WhatsApp, domisili). Setelah itu buka kegiatan yang kamu mau dan klik \"Ikut kegiatan\". Jadwalmu langsung tersimpan di dashboard.",
  },
  {
    q: "Berapa biayanya?",
    a: "Tergantung kegiatan: ada yang gratis, ada yang memakai donasi sukarela, dan ada yang berbayar untuk alat dan bahan. Biayanya selalu tertulis jelas di halaman detail kegiatan. Untuk saat ini pembayaran dilakukan langsung di lokasi.",
  },
  {
    q: "Di mana lokasi kegiatannya?",
    a: "Di sekitar Indralaya, berbeda-beda untuk tiap kegiatan. Alamat lengkap dan tautan Google Maps ada di halaman detail kegiatan.",
  },
  {
    q: "Kalau berhalangan hadir, bagaimana?",
    a: "Batalkan pendaftaran dari dashboard paling lambat H-1 supaya kursimu bisa dipakai orang lain.",
  },
  {
    q: "Apakah data saya aman?",
    a: "Data kamu hanya dipakai untuk urusan kegiatan, misalnya menghubungi peserta lewat WhatsApp kalau ada perubahan jadwal.",
  },
] as const;

export type SiteConfig = typeof siteConfig;
