import type { EducationItem, EducationStatus } from "@/data/portfolio";

export const EDUCATION_STATUSES: readonly EducationStatus[] = [
  "Graduated",
  "Undergraduate",
  "In-progress",
] as const;

export function normalizeEducationStatus(raw: unknown): EducationStatus {
  if (raw === "Graduated" || raw === "Undergraduate" || raw === "In-progress") {
    return raw;
  }
  return "Graduated";
}

export function formatSchoolYearRange(
  startYear: number,
  endYear: number | null,
  status: EducationStatus
): string {
  if (status === "In-progress" || endYear === null) {
    return `${startYear} – Present`;
  }
  return `${startYear} – ${endYear}`;
}

export function sortEducationHistory(items: EducationItem[]): EducationItem[] {
  return [...items].sort((a, b) => {
    const aInProgress = a.status === "In-progress" ? 1 : 0;
    const bInProgress = b.status === "In-progress" ? 1 : 0;
    if (aInProgress !== bInProgress) return bInProgress - aInProgress;

    const aEnd = a.status === "In-progress" ? Number.MAX_SAFE_INTEGER : (a.endYear ?? a.startYear);
    const bEnd = b.status === "In-progress" ? Number.MAX_SAFE_INTEGER : (b.endYear ?? b.startYear);
    if (aEnd !== bEnd) return bEnd - aEnd;

    return b.startYear - a.startYear;
  });
}
