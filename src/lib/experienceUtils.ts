import type { ExperienceItem } from "@/data/portfolio";

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const LONG_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export interface YearMonth {
  year: number;
  month: number;
}

export function parseYearMonth(ym: string): YearMonth | null {
  const match = /^(\d{4})-(\d{2})$/.exec(ym.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;
  return { year, month };
}

export function formatShortMonthYear(ym: string): string {
  const parsed = parseYearMonth(ym);
  if (!parsed) return ym;
  return `${SHORT_MONTHS[parsed.month - 1]} ${parsed.year}`;
}

export function formatLongMonthBulletYear(ym: string): string {
  const parsed = parseYearMonth(ym);
  if (!parsed) return ym;
  return `${LONG_MONTHS[parsed.month - 1]} • ${parsed.year}`;
}

export function getCurrentYearMonth(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function formatExperiencePeriod(
  startDate: string,
  endDate: string | null,
  current?: boolean
): string {
  const startLabel = formatShortMonthYear(startDate);
  if (current || !endDate) {
    return `${startLabel} – Present`;
  }
  return `${startLabel} – ${formatShortMonthYear(endDate)}`;
}

export function calculateExperienceDuration(
  startDate: string,
  endDate: string | null,
  current?: boolean,
  nowYearMonth?: YearMonth | null
): string {
  const start = parseYearMonth(startDate);
  if (!start) return "";

  const end =
    current || !endDate
      ? nowYearMonth ?? null
      : parseYearMonth(endDate);

  if (!end) return current ? "Present" : "";

  const totalMonths = (end.year - start.year) * 12 + (end.month - start.month) + 1;
  if (totalMonths <= 0) return "< 1 mo";

  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;

  const yearPart = years > 0 ? `${years} ${years === 1 ? "yr" : "yrs"}` : "";
  const monthPart = months > 0 ? `${months} ${months === 1 ? "mo" : "mos"}` : "";

  if (yearPart && monthPart) return `${yearPart} ${monthPart}`;
  return yearPart || monthPart || "< 1 mo";
}

export type ExperienceSortOrder = "desc" | "asc";

function toMonthKey(ym: string | null): number {
  if (!ym) return 0;
  const parsed = parseYearMonth(ym);
  if (!parsed) return 0;
  return parsed.year * 12 + parsed.month;
}

export function sortExperiences(
  items: ExperienceItem[],
  order: ExperienceSortOrder = "desc"
): ExperienceItem[] {
  return [...items].sort((a, b) => {
    const aCurrent = Boolean(a.current);
    const bCurrent = Boolean(b.current);
    const aStart = toMonthKey(a.startDate);
    const bStart = toMonthKey(b.startDate);
    const aEnd = aCurrent ? Number.MAX_SAFE_INTEGER : toMonthKey(a.endDate ?? a.startDate);
    const bEnd = bCurrent ? Number.MAX_SAFE_INTEGER : toMonthKey(b.endDate ?? b.startDate);

    if (order === "desc") {
      if (aCurrent !== bCurrent) return aCurrent ? -1 : 1;
      if (aEnd !== bEnd) return bEnd - aEnd;
      return bStart - aStart;
    }

    if (aStart !== bStart) return aStart - bStart;
    if (aCurrent !== bCurrent) return aCurrent ? 1 : -1;
    return aEnd - bEnd;
  });
}
