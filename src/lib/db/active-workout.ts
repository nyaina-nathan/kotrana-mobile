import type { ActiveWorkoutSnapshot } from "@/lib/data/types";
import { withDatabase } from "@/lib/db/database";

function parseSnapshot(raw: string): ActiveWorkoutSnapshot | null {
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") {
      return null;
    }
    const record = value as Record<string, unknown>;
    const {
      workoutId,
      performedAt,
      startedAtMs,
      pausedTotalMs,
      pausedAtMs,
      exercises,
    } = record;
    if (
      typeof workoutId !== "string" ||
      workoutId.length === 0 ||
      typeof performedAt !== "string" ||
      typeof startedAtMs !== "number" ||
      !Number.isFinite(startedAtMs) ||
      typeof pausedTotalMs !== "number" ||
      !Number.isFinite(pausedTotalMs) ||
      pausedTotalMs < 0 ||
      (pausedAtMs !== null &&
        (typeof pausedAtMs !== "number" || !Number.isFinite(pausedAtMs))) ||
      !Array.isArray(exercises)
    ) {
      return null;
    }
    const parsedExercises: ActiveWorkoutSnapshot["exercises"] = [];
    for (const item of exercises) {
      if (!item || typeof item !== "object") {
        return null;
      }
      const entry = item as Record<string, unknown>;
      if (
        typeof entry.id !== "string" ||
        entry.id.length === 0 ||
        typeof entry.name !== "string" ||
        (entry.trackingType !== "reps" && entry.trackingType !== "duration")
      ) {
        return null;
      }
      parsedExercises.push({
        id: entry.id,
        name: entry.name,
        trackingType: entry.trackingType,
      });
    }
    return {
      workoutId,
      performedAt,
      startedAtMs,
      pausedTotalMs,
      pausedAtMs: pausedAtMs as number | null,
      exercises: parsedExercises,
    };
  } catch {
    return null;
  }
}

export async function loadActiveWorkout(): Promise<ActiveWorkoutSnapshot | null> {
  const row = await withDatabase((db) =>
    db.getFirstAsync<{ state: string }>(
      "SELECT state FROM active_workout WHERE id = 1",
    ),
  );
  if (!row) {
    return null;
  }
  const parsed = parseSnapshot(row.state);
  if (!parsed) {
    await withDatabase((db) =>
      db.runAsync("DELETE FROM active_workout WHERE id = 1"),
    );
    return null;
  }
  return parsed;
}

export async function saveActiveWorkout(
  state: ActiveWorkoutSnapshot | null,
): Promise<void> {
  await withDatabase(async (db) => {
    if (state === null) {
      await db.runAsync("DELETE FROM active_workout WHERE id = 1");
      return;
    }
    await db.runAsync(
      "INSERT INTO active_workout (id, state) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET state = excluded.state",
      JSON.stringify(state),
    );
  });
}
