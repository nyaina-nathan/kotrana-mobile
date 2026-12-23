import {
  ApiError,
  NetworkError,
  type TrackingType,
} from "@/lib/api";

export type DateTimeRangeErrors = {
  startDate?: string;
  startTime?: string;
  endDate?: string;
  endTime?: string;
  range?: string;
};

export type ParsedDateTime = {
  date: Date | null;
  dateError?: string;
  timeError?: string;
};

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function formatDateInput(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function formatTimeInput(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function parseDateInput(dateText: string): {
  date: Date | null;
  error?: string;
} {
  const trimmedDate = dateText.trim();
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmedDate);
  if (!dateMatch) {
    return { date: null, error: "Use YYYY-MM-DD, e.g. 2026-12-23." };
  }

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1) {
    return { date: null, error: "Enter a valid calendar date." };
  }

  const daysInMonth = new Date(year, month, 0).getDate();
  if (day > daysInMonth) {
    return { date: null, error: "Enter a valid calendar date." };
  }

  return { date: new Date(year, month - 1, day) };
}

export function parseLocalDateTime(
  dateText: string,
  timeText: string,
): ParsedDateTime {
  const trimmedTime = timeText.trim();
  const dateParsed = parseDateInput(dateText);
  if (!dateParsed.date) {
    return { date: null, dateError: dateParsed.error };
  }

  const timeMatch = /^(\d{1,2}):(\d{2})$/.exec(trimmedTime);
  if (!timeMatch) {
    return { date: null, timeError: "Use 24-hour time, HH:MM." };
  }

  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  if (hour > 23 || minute > 59) {
    return { date: null, timeError: "Enter a valid 24-hour time." };
  }

  return {
    date: new Date(
      dateParsed.date.getFullYear(),
      dateParsed.date.getMonth(),
      dateParsed.date.getDate(),
      hour,
      minute,
      0,
      0,
    ),
  };
}

export function validateDateTimeRange(
  startDateText: string,
  startTimeText: string,
  endDateText: string,
  endTimeText: string,
):
  | { start: Date; end: Date; errors: null }
  | { start: null; end: null; errors: DateTimeRangeErrors } {
  const start = parseLocalDateTime(startDateText, startTimeText);
  const end = parseLocalDateTime(endDateText, endTimeText);

  const errors: DateTimeRangeErrors = {};
  if (start.dateError) {
    errors.startDate = start.dateError;
  }
  if (start.timeError) {
    errors.startTime = start.timeError;
  }
  if (end.dateError) {
    errors.endDate = end.dateError;
  }
  if (end.timeError) {
    errors.endTime = end.timeError;
  }

  if (start.date && end.date && end.date.getTime() <= start.date.getTime()) {
    errors.range = "Finish time must be after the start time.";
  }

  if (Object.keys(errors).length > 0 || !start.date || !end.date) {
    return { start: null, end: null, errors };
  }

  return { start: start.date, end: end.date, errors: null };
}

export function validateTrackingValue(
  raw: string,
  trackingType: TrackingType,
): { value: number | null; error?: string } {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    return {
      value: null,
      error:
        trackingType === "duration"
          ? "Enter seconds as a whole number."
          : "Enter reps as a whole number.",
    };
  }

  const value = Number(trimmed);
  if (!Number.isSafeInteger(value) || value < 1 || value > 1_000_000) {
    return {
      value: null,
      error:
        trackingType === "duration"
          ? "Duration must be between 1 and 1,000,000 seconds."
          : "Reps must be between 1 and 1,000,000.",
    };
  }

  return { value };
}

export function describeExerciseLoadError(error: unknown): string {
  if (error instanceof NetworkError) {
    return "Can't reach the server. Check your connection and try again.";
  }
  if (error instanceof ApiError && error.status >= 500) {
    return "The server isn't responding right now. Try again in a moment.";
  }
  return "Couldn't load your exercises. Try again.";
}

export function describeWorkoutsLoadError(error: unknown): string {
  if (error instanceof NetworkError) {
    return "Can't reach the server. Check your connection and try again.";
  }
  if (error instanceof ApiError && error.status >= 500) {
    return "The server isn't responding right now. Try again in a moment.";
  }
  return "Couldn't load your workouts. Try again.";
}

export function describeWorkoutDetailError(error: unknown): string {
  if (error instanceof NetworkError) {
    return "Can't reach the server. Check your connection and try again.";
  }
  if (error instanceof ApiError && error.status >= 500) {
    return "The server isn't responding right now. Try again in a moment.";
  }
  return "Couldn't load this workout. Try again.";
}

export function describeWorkoutActionError(
  error: unknown,
  fallback = "Couldn't save your workout. Try again.",
): string {
  if (error instanceof NetworkError) {
    return "Can't reach the server. Check your connection and try again.";
  }
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session expired. Sign in again.";
    }
    if (error.status === 400) {
      return error.messages[0] ?? "Check the entries and try again.";
    }
    if (error.status === 404) {
      return "This workout or set is no longer available. Reload and try again.";
    }
    if (error.status >= 500) {
      return "The server isn't responding right now. Try again in a moment.";
    }
    return error.messages[0] ?? fallback;
  }
  return fallback;
}

export function describeLogWorkoutError(error: unknown): string {
  if (error instanceof NetworkError) {
    return "Can't reach the server. Check your connection and try again.";
  }
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session expired. Sign in again.";
    }
    if (error.status === 400) {
      return error.messages[0] ?? "Check the entries and try again.";
    }
    if (error.status === 404) {
      return "A workout or exercise is no longer available. Reload and try again.";
    }
    if (error.status >= 500) {
      return "The server isn't responding right now. Try again in a moment.";
    }
    return error.messages[0] ?? "Couldn't log the workout. Try again.";
  }
  return "Couldn't log the workout. Try again.";
}
