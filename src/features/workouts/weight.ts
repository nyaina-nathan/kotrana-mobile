import type { WeightUnit } from "@/lib/api";

const KG_PER_LB = 0.45359237;
const MAX_WEIGHT_KG = 999.99;
const MAX_WEIGHT_LBS = 2204.6;

export type ParsedWeight =
  | { kg: number | null; error?: undefined }
  | { kg: null; error: string };

export function toKilograms(value: number, unit: WeightUnit): number {
  const kg = unit === "lbs" ? value * KG_PER_LB : value;
  return Math.round(kg * 1000) / 1000;
}

export function fromKilograms(weightKg: number, unit: WeightUnit): number {
  return unit === "lbs" ? weightKg / KG_PER_LB : weightKg;
}

/** Formats a stored kg weight for display in the given unit, trimming zeros. */
export function formatWeightValue(weightKg: number, unit: WeightUnit): string {
  const value = fromKilograms(weightKg, unit);
  return String(Number(value.toFixed(2)));
}

export function formatSetWeight(weightKg: number, unit: WeightUnit): string {
  return `${formatWeightValue(weightKg, unit)} ${unit}`;
}

export function validateWeightInput(
  raw: string,
  unit: WeightUnit,
): ParsedWeight {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { kg: null };
  }

  if (!/^\d+(?:\.\d{1,2})?$/.test(trimmed)) {
    return {
      kg: null,
      error: "Enter weight as a number, e.g. 20 or 22.5.",
    };
  }

  const amount = Number(trimmed);
  const max = unit === "kg" ? MAX_WEIGHT_KG : MAX_WEIGHT_LBS;
  if (!Number.isFinite(amount) || amount < 0 || amount > max) {
    return {
      kg: null,
      error: `Weight must be between 0 and ${max} ${unit}.`,
    };
  }

  return { kg: toKilograms(amount, unit) };
}
