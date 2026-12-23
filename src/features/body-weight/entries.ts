import type { BodyWeightEntry } from "@/lib/api";

/**
 * Oldest first, using the measurement day and then recording time so several
 * readings on one day keep their entry order.
 */
export function sortBodyWeights(
  entries: readonly BodyWeightEntry[],
): BodyWeightEntry[] {
  return [...entries].sort((a, b) => {
    if (a.measuredOn !== b.measuredOn) {
      return a.measuredOn < b.measuredOn ? -1 : 1;
    }
    const createdA = Date.parse(a.createdAt);
    const createdB = Date.parse(b.createdAt);
    if (
      Number.isFinite(createdA) &&
      Number.isFinite(createdB) &&
      createdA !== createdB
    ) {
      return createdA - createdB;
    }
    if (a.createdAt !== b.createdAt) {
      return a.createdAt < b.createdAt ? -1 : 1;
    }
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

export function latestBodyWeight(
  entries: readonly BodyWeightEntry[],
): BodyWeightEntry | null {
  const sorted = sortBodyWeights(entries);
  return sorted.length > 0 ? sorted[sorted.length - 1] : null;
}
