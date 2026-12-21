import type { ActivityDay, Weekday } from "@/lib/api";

const MONTH_LABELS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
] as const;

const WEEKDAY_BY_INDEX: Weekday[] = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

const OVERVIEW_MONTHS = 3;

export type MonthDescriptor = {
  key: string;
  label: string;
  year: number;
  month: number;
};

export type ActivityRange = {
  from: string;
  to: string;
  months: MonthDescriptor[];
};

export type ActivityCell = {
  date: string;
  day: number;
  /** `null` marks a future day that has not happened yet. */
  count: number | null;
};

export type ActivityWeek = (ActivityCell | null)[];

export type ActivityMonth = MonthDescriptor & {
  weeks: ActivityWeek[];
};

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function utcDateString(year: number, month: number, day: number): string {
  return `${year}-${pad2(month + 1)}-${pad2(day)}`;
}

/**
 * The overview covers the current UTC month and the two months before it,
 * ending today. UTC keeps the date range aligned with the activity endpoint.
 */
export function getThreeMonthRange(now: Date = new Date()): ActivityRange {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const day = now.getUTCDate();

  const months: MonthDescriptor[] = [];
  for (let index = 0; index < OVERVIEW_MONTHS; index += 1) {
    const offset = index - (OVERVIEW_MONTHS - 1);
    const firstOfMonth = new Date(Date.UTC(year, month + offset, 1));
    const monthYear = firstOfMonth.getUTCFullYear();
    const monthIndex = firstOfMonth.getUTCMonth();
    months.push({
      key: `${monthYear}-${pad2(monthIndex + 1)}`,
      label: MONTH_LABELS[monthIndex],
      year: monthYear,
      month: monthIndex,
    });
  }

  const start = new Date(Date.UTC(year, month - (OVERVIEW_MONTHS - 1), 1));

  return {
    from: utcDateString(
      start.getUTCFullYear(),
      start.getUTCMonth(),
      start.getUTCDate(),
    ),
    to: utcDateString(year, month, day),
    months,
  };
}

/**
 * Builds Monday-first calendar weeks for one month. Leading/trailing padding
 * cells are `null`; future days inside the month have a `null` count.
 */
function buildMonthWeeks(
  year: number,
  month: number,
  today: string,
  countsByDate: Map<string, number>,
): ActivityWeek[] {
  const firstDay = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const mondayOffset = (firstDay + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

  const cells: (ActivityCell | null)[] = Array.from(
    { length: mondayOffset },
    () => null,
  );

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = utcDateString(year, month, day);
    cells.push({
      date,
      day,
      count: date > today ? null : (countsByDate.get(date) ?? 0),
    });
  }

  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  const weeks: ActivityWeek[] = [];
  for (let index = 0; index < cells.length; index += 7) {
    weeks.push(cells.slice(index, index + 7));
  }
  return weeks;
}

export function buildActivityMonths(
  range: ActivityRange,
  days: ActivityDay[],
): ActivityMonth[] {
  const countsByDate = new Map(days.map((day) => [day.date, day.count]));

  return range.months.map((month) => ({
    ...month,
    weeks: buildMonthWeeks(
      month.year,
      month.month,
      range.to,
      countsByDate,
    ),
  }));
}

export function getLocalWeekday(now: Date = new Date()): Weekday {
  return WEEKDAY_BY_INDEX[now.getDay()];
}

export function formatLongDate(date: Date): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      weekday: "long",
      day: "numeric",
      month: "long",
    })
      .format(date)
      .toUpperCase();
  } catch {
    return date.toDateString().toUpperCase();
  }
}

export function formatWeekdayLabel(weekday: Weekday): string {
  return weekday.charAt(0).toUpperCase() + weekday.slice(1);
}

export function isRestLabel(raw: string): boolean {
  const normalized = raw.trim().toLowerCase();
  return (
    normalized === "rest" ||
    normalized === "rest day" ||
    normalized === "recovery"
  );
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
