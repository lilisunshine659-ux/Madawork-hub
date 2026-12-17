import type { Locale } from "./dict";

const TZ = "Indian/Antananarivo";

const DAYS: Record<Locale, string[]> = {
  fr: ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"],
  mg: ["Alahady", "Alatsinainy", "Talata", "Alarobia", "Alakamisy", "Zoma", "Asabotsy"],
};

const MONTHS: Record<Locale, string[]> = {
  fr: [
    "janvier", "février", "mars", "avril", "mai", "juin",
    "juillet", "août", "septembre", "octobre", "novembre", "décembre",
  ],
  mg: [
    "Janoary", "Febroary", "Martsa", "Aprily", "Mey", "Jona",
    "Jolay", "Aogositra", "Septambra", "Oktobra", "Novambra", "Desambra",
  ],
};

const WEEKDAY_INDEX: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

const partsFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: TZ,
  weekday: "short",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function parts(date: Date) {
  const p: Record<string, string> = {};
  for (const part of partsFormat.formatToParts(date)) p[part.type] = part.value;
  return {
    weekday: WEEKDAY_INDEX[p.weekday] ?? 0,
    year: Number(p.year),
    month: Number(p.month),
    day: Number(p.day),
    hour: p.hour,
    minute: p.minute,
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Calendar day in Madagascar time, e.g. "2026-01-14". */
export function dayKey(date: Date): string {
  const p = parts(date);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** "Mardi 14 janvier" / "Talata 14 Janoary" */
export function formatDay(date: Date, locale: Locale): string {
  const p = parts(date);
  const s = `${DAYS[locale][p.weekday]} ${p.day} ${MONTHS[locale][p.month - 1]}`;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "14 janvier 2026" */
export function formatDate(date: Date, locale: Locale): string {
  const p = parts(date);
  return `${p.day} ${MONTHS[locale][p.month - 1]} ${p.year}`;
}

/** "14/01/2026 09:30" */
export function formatDateTime(date: Date): string {
  const p = parts(date);
  return `${pad(p.day)}/${pad(p.month)}/${p.year} ${p.hour}:${p.minute}`;
}

/** "10 000 Ar" */
export function ariary(amount: number): string {
  return `${String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f")}\u00a0Ar`;
}

/** Accepts http(s) links, bare t.me / wa.me links and @telegram handles. Rejects everything else. */
export function safeUrl(input: string): string | null {
  let raw = input.trim();
  if (!raw) return null;
  if (/^@[A-Za-z0-9_]{3,32}$/.test(raw)) raw = `https://t.me/${raw.slice(1)}`;
  else if (!/^[a-z][a-z0-9+.-]*:/i.test(raw)) raw = `https://${raw}`;
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname.includes(".")) return null;
    return url.href;
  } catch {
    return null;
  }
}

export const PLATFORMS = [
  { id: "instagram", label: "Instagram" },
  { id: "twitter", label: "Twitter / X" },
  { id: "threads", label: "Threads" },
  { id: "telegram", label: "Telegram" },
  { id: "other", label: "Autre" },
] as const;

/** True when the date exists and is still ahead of now (e.g. an active Premium end date). */
export function isFuture(date: Date | null): boolean {
  return date !== null && date.getTime() > Date.now();
}
