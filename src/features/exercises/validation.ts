import { ApiError, NetworkError } from "@/lib/api";

export const EXERCISE_NAME_MAX_LENGTH = 80;

export type ExerciseFormFailure = {
  fields: { name?: string };
  message: string | null;
  stale: boolean;
};

export type ExerciseDeleteFailure = {
  message: string;
  stale: boolean;
};

export type ExerciseSaveMode = "create" | "edit";

function capitalize(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) {
    return trimmed;
  }
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function humanizeNameMessage(raw: string): string {
  const text = raw.trim().replace(/^property\s+name\s+/, "");

  if (/(empty|required|at least 1|min)/i.test(text)) {
    return "Enter an exercise name.";
  }

  const capitalized = capitalize(text);
  return /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`;
}

function serverMessage(messages: string[], fallback: string): string {
  const first = messages.find((message) => message.trim().length > 0);
  if (!first) {
    return fallback;
  }
  const capitalized = capitalize(first);
  return /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`;
}

export function validateExerciseName(raw: string): string | undefined {
  const name = raw.trim();

  if (!name) {
    return "Enter an exercise name.";
  }
  if (name.length > EXERCISE_NAME_MAX_LENGTH) {
    return `Keep the name to ${EXERCISE_NAME_MAX_LENGTH} characters or fewer.`;
  }
  return undefined;
}

export function getExerciseSaveFailure(
  error: unknown,
  mode: ExerciseSaveMode,
): ExerciseFormFailure {
  const fallback =
    mode === "create"
      ? "Couldn't create the exercise. Try again."
      : "Couldn't save your changes. Try again.";

  if (error instanceof NetworkError) {
    return {
      fields: {},
      message: "Can't reach the server. Check your connection and try again.",
      stale: false,
    };
  }

  if (error instanceof ApiError) {
    if (error.status === 409) {
      return {
        fields: { name: "An exercise with this name already exists." },
        message: null,
        stale: false,
      };
    }

    if (error.status === 400) {
      const nameMessage = error.messages.find((message) => /name/i.test(message));
      if (nameMessage) {
        return {
          fields: { name: humanizeNameMessage(nameMessage) },
          message: null,
          stale: false,
        };
      }
      return {
        fields: {},
        message: serverMessage(error.messages, "Check the exercise details and try again."),
        stale: false,
      };
    }

    if (error.status === 404) {
      return {
        fields: {},
        message: "This exercise no longer exists. The list will be refreshed.",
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

  return { fields: {}, message: fallback, stale: false };
}

export function getExerciseDeleteFailure(
  error: unknown,
): ExerciseDeleteFailure {
  if (error instanceof NetworkError) {
    return {
      message: "Can't reach the server. Check your connection and try again.",
      stale: false,
    };
  }

  if (error instanceof ApiError) {
    if (error.status === 404) {
      return {
        message: "This exercise no longer exists. The list will be refreshed.",
        stale: true,
      };
    }
    if (error.status === 400) {
      return {
        message: "This exercise can't be deleted.",
        stale: false,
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

  return { message: "Couldn't delete this exercise. Try again.", stale: false };
}
