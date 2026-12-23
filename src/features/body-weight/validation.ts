import {
  isValidDateOnly,
  todayLocalDate,
} from "@/features/body-weight/date";
import { toKilograms } from "@/features/workouts/weight";
import { ApiError, NetworkError, type WeightUnit } from "@/lib/api";

const MAX_WEIGHT_KG = 999.999;
const MAX_WEIGHT_LBS = 2204.6;

export type ParsedBodyWeight =
  | { kg: number; error?: undefined }
  | { kg: null; error: string };

export function validateBodyWeightInput(
  raw: string,
  unit: WeightUnit,
): ParsedBodyWeight {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { kg: null, error: "Enter your body weight." };
  }
  if (!/^\d+(?:\.\d{1,2})?$/.test(trimmed)) {
    return {
      kg: null,
      error: "Enter weight as a number, e.g. 72.4.",
    };
  }

  const amount = Number(trimmed);
  const max = unit === "kg" ? MAX_WEIGHT_KG : MAX_WEIGHT_LBS;
  if (!Number.isFinite(amount) || amount <= 0 || amount > max) {
    return {
      kg: null,
      error: `Weight must be more than 0 and at most ${max} ${unit}.`,
    };
  }

  const kg = toKilograms(amount, unit);
  if (kg > MAX_WEIGHT_KG) {
    return {
      kg: null,
      error: `Weight must be at most ${max} ${unit}.`,
    };
  }
  return { kg };
}

export function validateMeasuredOn(
  raw: string,
  now: Date = new Date(),
): { date: string; error?: undefined } | { date: null; error: string } {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { date: todayLocalDate(now) };
  }
  if (!isValidDateOnly(trimmed)) {
    return { date: null, error: "Use a valid date, YYYY-MM-DD." };
  }
  if (trimmed > todayLocalDate(now)) {
    return { date: null, error: "Date can't be in the future." };
  }
  return { date: trimmed };
}

export function describeSaveBodyWeightError(error: unknown): string {
  if (error instanceof NetworkError) {
    return "Can't reach the server. Check your connection and try again.";
  }
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session expired. Sign in again.";
    }
    if (error.status === 400) {
      return error.messages[0] ?? "Check the weight and date and try again.";
    }
    if (error.status >= 500) {
      return "The server isn't responding right now. Try again in a moment.";
    }
    return error.messages[0] ?? "Couldn't save your weight. Try again.";
  }
  return "Couldn't save your weight. Try again.";
}
