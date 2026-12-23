import {
  formatDateInput,
  parseDateInput,
} from "@/features/workouts/validation";

export type WorkoutDateRange = {
  from: string | null;
  to: string | null;
};

export type WorkoutQueryRange = {
  from?: string;
  to?: string;
};

export type WorkoutDateRangeErrors = {
  from?: string;
  to?: string;
  range?: string;
};

export function validateWorkoutDateRange(
  fromText: string,
  toText: string,
):
  | { range: WorkoutDateRange; errors: null }
  | { range: null; errors: WorkoutDateRangeErrors } {
  const trimmedFrom = fromText.trim();
  const trimmedTo = toText.trim();
  const fromParsed = trimmedFrom ? parseDateInput(trimmedFrom) : null;
  const toParsed = trimmedTo ? parseDateInput(trimmedTo) : null;

  const errors: WorkoutDateRangeErrors = {};
  if (fromParsed?.error) {
    errors.from = fromParsed.error;
  }
  if (toParsed?.error) {
    errors.to = toParsed.error;
  }
  if (
    fromParsed?.date &&
    toParsed?.date &&
    fromParsed.date.getTime() > toParsed.date.getTime()
  ) {
    errors.range = "The end date must be on or after the start date.";
  }

  if (Object.keys(errors).length > 0) {
    return { range: null, errors };
  }

  return {
    range: {
      from: fromParsed?.date ? formatDateInput(fromParsed.date) : null,
      to: toParsed?.date ? formatDateInput(toParsed.date) : null,
    },
    errors: null,
  };
}

export function hasWorkoutDateRange(range: WorkoutDateRange | null): boolean {
  return Boolean(range && (range.from || range.to));
}

/**
 * Converts date-only bounds into inclusive local-day timestamps for the
 * workouts query, so the selected days match the local dates on workout cards.
 */
export function toWorkoutQueryRange(
  fromDate: string | null | undefined,
  toDate: string | null | undefined,
): WorkoutQueryRange {
  const query: WorkoutQueryRange = {};
  const from = fromDate ? parseDateInput(fromDate).date : null;
  if (from) {
    query.from = new Date(
      from.getFullYear(),
      from.getMonth(),
      from.getDate(),
      0,
      0,
      0,
      0,
    ).toISOString();
  }

  const to = toDate ? parseDateInput(toDate).date : null;
  if (to) {
    query.to = new Date(
      to.getFullYear(),
      to.getMonth(),
      to.getDate(),
      23,
      59,
      59,
      999,
    ).toISOString();
  }

  return query;
}

function formatRangeDate(value: string): string {
  const parsed = parseDateInput(value).date;
  if (!parsed) {
    return value;
  }
  try {
    return new Intl.DateTimeFormat(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(parsed);
  } catch {
    return value;
  }
}

export function formatWorkoutDateRange(range: WorkoutDateRange | null): string {
  if (!range || (!range.from && !range.to)) {
    return "Any date";
  }
  if (range.from && range.to) {
    if (range.from === range.to) {
      return formatRangeDate(range.from);
    }
    return `${formatRangeDate(range.from)} – ${formatRangeDate(range.to)}`;
  }
  if (range.from) {
    return `From ${formatRangeDate(range.from)}`;
  }
  if (range.to) {
    return `Until ${formatRangeDate(range.to)}`;
  }
  return "Any date";
}
