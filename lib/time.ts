const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;
const RESET_HOUR_OFFSET_MS = 6 * 60 * 60 * 1000;

/**
 * O'zbekiston vaqti (Asia/Tashkent, UTC+5) bo'yicha 06:00 dan boshlanadigan
 * mantiqiy ish sanasini (YYYY-MM-DD) qaytaradi.
 * Masalan: 2026-12-28 05:59 -> "2026-12-27"
 *          2026-12-28 06:00 -> "2026-12-28"
 */
export function getWorkDate(date: Date = new Date()): string {
  const shifted = new Date(
    date.getTime() + TASHKENT_OFFSET_MS - RESET_HOUR_OFFSET_MS,
  );
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const day = String(shifted.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * ISO vaqt belgisini Asia/Tashkent (UTC+5) bo'yicha "HH:MM" ko'rinishiga o'giradi.
 */
export function formatTashkentTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";

  const shifted = new Date(date.getTime() + TASHKENT_OFFSET_MS);
  const hours = String(shifted.getUTCHours()).padStart(2, "0");
  const minutes = String(shifted.getUTCMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

/**
 * "YYYY-MM-DD" sanani "DD.MM.YYYY" formatiga o'giradi.
 */
export function formatDateUz(dateStr: string | Date | null | undefined): string {
  if (!dateStr) return "—";
  const raw =
    dateStr instanceof Date
      ? dateStr.toISOString().slice(0, 10)
      : String(dateStr).slice(0, 10);
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return raw;
  return `${match[3]}.${match[2]}.${match[1]}`;
}

/**
 * "YYYY-MM-DD" ko'rinishidagi sana to'g'riligini tekshiradi.
 */
export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/**
 * PostgreSQL'dan kelgan DATE qiymatini "YYYY-MM-DD" ko'rinishida normallashtiradi.
 */
export function normalizeDbDate(value: string | Date): string {
  if (value instanceof Date) {
    const shifted = new Date(value.getTime() + TASHKENT_OFFSET_MS);
    const y = shifted.getUTCFullYear();
    const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
    const d = String(shifted.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return String(value).slice(0, 10);
}
