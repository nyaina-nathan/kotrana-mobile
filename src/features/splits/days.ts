import type { SplitDays, Weekday } from "@/lib/api";

export const WEEKDAYS: readonly Weekday[] = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

export const WEEKDAY_SHORT_LABELS: Record<Weekday, string> = {
  monday: "Mo",
  tuesday: "Tu",
  wednesday: "We",
  thursday: "Th",
  friday: "Fr",
  saturday: "Sa",
  sunday: "Su",
};

export function isRestLabel(raw: string): boolean {
  const normalized = raw.trim().toLowerCase();
  return (
    normalized === "rest" ||
    normalized === "rest day" ||
    normalized === "recovery"
  );
}

export function formatWeekdayLabel(weekday: Weekday): string {
  return weekday.charAt(0).toUpperCase() + weekday.slice(1);
}

export function formatSplitLabel(raw: string): string {
  const text = raw.trim();
  if (!text) {
    return "Rest day";
  }
  if (isRestLabel(text)) {
    return "Rest day";
  }
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function createDefaultSplitDays(): SplitDays {
  return {
    monday: "Rest",
    tuesday: "Rest",
    wednesday: "Rest",
    thursday: "Rest",
    friday: "Rest",
    saturday: "Rest",
    sunday: "Rest",
  };
}

export function cloneSplitDays(days: SplitDays): SplitDays {
  return {
    monday: days.monday,
    tuesday: days.tuesday,
    wednesday: days.wednesday,
    thursday: days.thursday,
    friday: days.friday,
    saturday: days.saturday,
    sunday: days.sunday,
  };
}

export function isTrainingDay(label: string): boolean {
  return !isRestLabel(label);
}

export function countTrainingDays(days: SplitDays): number {
  return WEEKDAYS.filter((weekday) => isTrainingDay(days[weekday])).length;
}

export function getSplitSummary(days: SplitDays): string {
  const labels: string[] = [];
  const seen = new Set<string>();

  for (const weekday of WEEKDAYS) {
    const raw = days[weekday];
    if (!raw.trim() || isRestLabel(raw)) {
      continue;
    }

    const label = formatSplitLabel(raw);
    const key = label.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      labels.push(label);
    }
  }

  return labels.length > 0 ? labels.join(" · ") : "Rest week";
}

export function formatSplitDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  try {
    const sameYear = date.getFullYear() === new Date().getFullYear();
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      ...(sameYear ? null : { year: "numeric" as const }),
    })
      .format(date)
      .toUpperCase();
  } catch {
    return date
      .toLocaleDateString(undefined, { month: "short", day: "numeric" })
      .toUpperCase();
  }
}
