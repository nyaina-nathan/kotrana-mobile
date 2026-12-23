import type { FinishExercise, TrackingType } from "@/lib/api";

export function formatElapsed(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number) => String(value).padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

export function computeDurationMinutes(elapsedMs: number): number {
  return Math.max(0, Math.round(elapsedMs / 60000));
}

export function formatDurationMinutes(minutes: number): string {
  return `${Math.max(0, Math.round(minutes))} min`;
}

export function formatTrackingValue(
  trackingType: TrackingType,
  value: number,
): string {
  if (trackingType === "duration") {
    return `${value} sec`;
  }
  return `${value} ${value === 1 ? "rep" : "reps"}`;
}

export function formatTotalValue(
  unit: TrackingType | string,
  value: number,
): string {
  if (unit === "duration") {
    return `${value} sec`;
  }
  return `${value} ${value === 1 ? "rep" : "reps"}`;
}

function formatWith(
  iso: string,
  options: Intl.DateTimeFormatOptions,
  fallback: (date: Date) => string,
): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  try {
    return new Intl.DateTimeFormat(undefined, options).format(date);
  } catch {
    return fallback(date);
  }
}

export function formatWorkoutDay(iso: string): string {
  return formatWith(
    iso,
    {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    },
    (date) => date.toLocaleDateString(),
  );
}

export function formatWorkoutTime(iso: string): string {
  return formatWith(
    iso,
    {
      hour: "2-digit",
      minute: "2-digit",
    },
    (date) => date.toLocaleTimeString(),
  );
}

export function formatWorkoutDateTime(iso: string): string {
  return formatWith(
    iso,
    {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    },
    (date) => date.toLocaleString(),
  );
}

export function formatExerciseComparison(entry: FinishExercise): string {
  const total = `${formatTotalValue(entry.unit, entry.total)} total`;
  if (entry.difference === null) {
    return `${total} · first time`;
  }
  if (entry.difference === 0) {
    return `${total} · same as last time`;
  }
  const sign = entry.difference > 0 ? "+" : "";
  return `${total} · ${sign}${entry.difference} vs last time`;
}
