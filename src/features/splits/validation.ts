import {
  ApiError,
  NetworkError,
  type SplitDays,
  type Weekday,
} from "@/lib/api";
import {
  WEEKDAYS,
  formatWeekdayLabel,
} from "@/features/splits/days";

export const SPLIT_DAY_MAX_LENGTH = 50;

export type SplitDayErrors = Partial<Record<Weekday, string>>;

export type SplitSaveFailure = {
  fields: SplitDayErrors;
  message: string | null;
  stale: boolean;
};

export type SplitDeleteFailure = {
  message: string;
  stale: boolean;
};

function capitalize(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) {
    return trimmed;
  }
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function serverMessage(messages: string[], fallback: string): string {
  const first = messages.find((message) => message.trim().length > 0);
  if (!first) {
    return fallback;
  }
  const capitalized = capitalize(first);
  return /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`;
}

function humanizeDayMessage(raw: string, weekday: Weekday): string {
  const label = formatWeekdayLabel(weekday);

  if (/(empty|required|at least 1|shorter than|min)/i.test(raw)) {
    return `Enter a label for ${label}.`;
  }
  if (/(longer|maximum|at most|max|50)/i.test(raw)) {
    return `Keep ${label} to ${SPLIT_DAY_MAX_LENGTH} characters or fewer.`;
  }

  const text = capitalize(
    raw.replace(/^property\s+/, "").replace(/^days\./i, ""),
  );
  return /[.!?]$/.test(text) ? text : `${text}.`;
}

export function validateSplitDays(days: SplitDays): SplitDayErrors {
  const errors: SplitDayErrors = {};

  for (const weekday of WEEKDAYS) {
    const value = days[weekday].trim();

    if (!value) {
      errors[weekday] = `Enter a label for ${formatWeekdayLabel(weekday)}.`;
    } else if (value.length > SPLIT_DAY_MAX_LENGTH) {
      errors[weekday] =
        `Keep ${formatWeekdayLabel(weekday)} to ${SPLIT_DAY_MAX_LENGTH} characters or fewer.`;
    }
  }

  return errors;
}

export function hasSplitDayErrors(errors: SplitDayErrors): boolean {
  return WEEKDAYS.some((weekday) => Boolean(errors[weekday]));
}

export function trimSplitDays(days: SplitDays): SplitDays {
  return {
    monday: days.monday.trim(),
    tuesday: days.tuesday.trim(),
    wednesday: days.wednesday.trim(),
    thursday: days.thursday.trim(),
    friday: days.friday.trim(),
    saturday: days.saturday.trim(),
    sunday: days.sunday.trim(),
  };
}

export function getSplitSaveFailure(error: unknown): SplitSaveFailure {
  if (error instanceof NetworkError) {
    return {
      fields: {},
      message: "Can't reach the server. Check your connection and try again.",
      stale: false,
    };
  }

  if (error instanceof ApiError) {
    if (error.status === 400) {
      const fields: SplitDayErrors = {};
      const general: string[] = [];

      for (const raw of error.messages) {
        const lower = raw.toLowerCase();
        const weekday = WEEKDAYS.find((day) => lower.includes(day));

        if (weekday && !fields[weekday]) {
          fields[weekday] = humanizeDayMessage(raw, weekday);
        } else if (!weekday) {
          general.push(raw);
        }
      }

      return {
        fields,
        message: general.length > 0
          ? serverMessage(general, "Check the weekly schedule and try again.")
          : null,
        stale: false,
      };
    }

    if (error.status === 404) {
      return {
        fields: {},
        message: "This split no longer exists. It may have been deleted.",
        stale: true,
      };
    }

    if (error.status === 401) {
      return {
        fields: {},
        message: "Your session has expired. Sign in again to continue.",
        stale: false,
      };
    }

    if (error.status >= 500) {
      return {
        fields: {},
        message: "The server isn't responding right now. Try again in a moment.",
        stale: false,
      };
    }
  }

  return {
    fields: {},
    message: "Couldn't save the split. Try again.",
    stale: false,
  };
}

export function getSplitDeleteFailure(error: unknown): SplitDeleteFailure {
  if (error instanceof NetworkError) {
    return {
      message: "Can't reach the server. Check your connection and try again.",
      stale: false,
    };
  }

  if (error instanceof ApiError) {
    if (error.status === 404) {
      return {
        message: "This split no longer exists. It may have already been deleted.",
        stale: true,
      };
    }
    if (error.status === 401) {
      return {
        message: "Your session has expired. Sign in again to continue.",
        stale: false,
      };
    }
    if (error.status >= 500) {
      return {
        message: "The server isn't responding right now. Try again in a moment.",
        stale: false,
      };
    }
  }

  return { message: "Couldn't delete this split. Try again.", stale: false };
}
