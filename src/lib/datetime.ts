/**
 * Semua tampilan tanggal/jam memakai zona Asia/Jakarta (WIB, UTC+7, tanpa DST),
 * apa pun zona waktu server (Vercel berjalan di UTC).
 * Format standar: "Sabtu, 6 Des 2026 · 08.00"
 */
export const TIME_ZONE = "Asia/Jakarta";
const WIB_OFFSET = "+07:00";

const dateFmt = new Intl.DateTimeFormat("id-ID", {
  timeZone: TIME_ZONE,
  weekday: "long",
  day: "numeric",
  month: "short",
  year: "numeric",
});

const shortDateFmt = new Intl.DateTimeFormat("id-ID", {
  timeZone: TIME_ZONE,
  day: "numeric",
  month: "short",
  year: "numeric",
});

const timeFmt = new Intl.DateTimeFormat("id-ID", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const partsFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const monthYearFmt = new Intl.DateTimeFormat("id-ID", {
  timeZone: TIME_ZONE,
  month: "long",
  year: "numeric",
});

type DateInput = string | number | Date;

/**
 * Waktu sekarang (ms). Dipakai Server Component untuk status "sudah lewat / kuota".
 * Panggil hanya di dalam "use cache" atau setelah `await connection()` supaya
 * Next.js tahu nilainya boleh berbeda antar request.
 */
export function currentTimestamp() {
  return Date.now();
}

/** "Desember 2026" */
export function formatMonthYear(value: DateInput) {
  return monthYearFmt.format(toDate(value));
}
const toDate = (value: DateInput) => (value instanceof Date ? value : new Date(value));

/** "Sabtu, 6 Des 2026" */
export function formatDate(value: DateInput) {
  return dateFmt.format(toDate(value));
}

/** "6 Des 2026" */
export function formatShortDate(value: DateInput) {
  return shortDateFmt.format(toDate(value));
}

/** "08.00" */
export function formatTime(value: DateInput) {
  return timeFmt.format(toDate(value)).replace(":", ".");
}

/** "Sabtu, 6 Des 2026 · 08.00" */
export function formatDateTime(value: DateInput) {
  return `${formatDate(value)} · ${formatTime(value)}`;
}

/** "08.00–11.00 WIB" */
export function formatTimeRange(start: DateInput, end: DateInput) {
  return `${formatTime(start)}–${formatTime(end)} WIB`;
}

/** Bagian tanggal & jam WIB untuk mengisi input form: { date: "2026-12-06", time: "08:00" } */
export function toWibParts(value: DateInput) {
  const parts = Object.fromEntries(
    partsFmt.formatToParts(toDate(value)).map((p) => [p.type, p.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
  };
}

/** Input form WIB ("2026-12-06", "08:00") → ISO string yang dipahami Postgres. */
export function fromWibParts(date: string, time: string) {
  return `${date}T${time}:00${WIB_OFFSET}`;
}

/** Batas batal "sampai H-1" = 00.00 WIB pada hari kegiatan (sama dengan fungsi SQL). */
export function cancellationDeadline(startsAt: DateInput) {
  const { date } = toWibParts(startsAt);
  return new Date(`${date}T00:00:00${WIB_OFFSET}`);
}

/** Selisih hari kalender WIB antara hari ini dan tanggal kegiatan (H-n). */
export function daysUntil(value: DateInput, now: DateInput = new Date()) {
  const a = new Date(`${toWibParts(now).date}T00:00:00${WIB_OFFSET}`).getTime();
  const b = new Date(`${toWibParts(value).date}T00:00:00${WIB_OFFSET}`).getTime();
  return Math.round((b - a) / 86_400_000);
}
