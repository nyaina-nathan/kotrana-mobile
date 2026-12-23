import type { SQLiteDatabase } from "expo-sqlite";

import { notifyDataChanged } from "@/lib/data/data-version";
import {
  ApiError,
  type ActivityDay,
  type CreateSetInput,
  type CreateWorkoutInput,
  type FinishExercise,
  type FinishResult,
  type FinishWorkoutInput,
  type ListWorkoutsParams,
  type PaginatedWorkouts,
  type TrackingType,
  type UpdateSetInput,
  type UpdateWorkoutInput,
  type WeightUnit,
  type Workout,
  type WorkoutDetail,
  type WorkoutListItem,
  type WorkoutSet,
} from "@/lib/api";
import { withDatabase, withTransaction } from "@/lib/db/database";
import { newId, normalizeIso, nowIso } from "@/lib/db/util";

export type WorkoutRow = {
  id: string;
  performed_at: string;
  finished_at: string | null;
  duration_minutes: number;
  notes: string | null;
  updated_at: string;
  deleted_at: string | null;
  dirty: number;
  synced: number;
  rejected: number;
};

export type SetRow = {
  id: string;
  workout_id: string;
  exercise_id: string;
  position: number;
  reps: number | null;
  duration_seconds: number | null;
  weight_kg: number | null;
  weight_unit: WeightUnit;
  updated_at: string;
  deleted_at: string | null;
  dirty: number;
  synced: number;
  rejected: number;
};

type ExerciseLiteRow = {
  id: string;
  name: string;
  tracking_type: TrackingType;
  archived_at: string | null;
};

function toWorkout(row: WorkoutRow): Workout {
  return {
    id: row.id,
    performedAt: row.performed_at,
    finishedAt: row.finished_at,
    durationMinutes: row.duration_minutes,
    notes: row.notes,
  };
}

function toWorkoutSet(row: SetRow): WorkoutSet {
  return {
    id: row.id,
    exerciseId: row.exercise_id,
    position: row.position,
    reps: row.reps,
    durationSeconds: row.duration_seconds,
    weightKg: row.weight_kg,
    weightUnit: row.weight_unit === "lbs" ? "lbs" : "kg",
  };
}

async function readWorkout(
  db: SQLiteDatabase,
  id: string,
): Promise<WorkoutRow | null> {
  return db.getFirstAsync<WorkoutRow>(
    "SELECT * FROM workouts WHERE id = ? AND deleted_at IS NULL",
    id,
  );
}

async function readSet(db: SQLiteDatabase, id: string): Promise<SetRow> {
  const row = await db.getFirstAsync<SetRow>("SELECT * FROM sets WHERE id = ?", id);
  if (!row) {
    throw new Error("Set row missing");
  }
  return row;
}

export async function listWorkouts(
  params: ListWorkoutsParams = {},
): Promise<PaginatedWorkouts> {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.max(1, params.limit ?? 20);

  return withDatabase(async (db) => {
    const conditions = ["deleted_at IS NULL"];
    const args: (string | number)[] = [];
    if (params.from) {
      conditions.push("performed_at >= ?");
      args.push(normalizeIso(params.from));
    }
    if (params.to) {
      conditions.push("performed_at <= ?");
      args.push(normalizeIso(params.to));
    }
    const where = conditions.join(" AND ");

    const countRow = await db.getFirstAsync<{ total: number }>(
      `SELECT COUNT(*) AS total FROM workouts WHERE ${where}`,
      ...args,
    );
    const total = countRow?.total ?? 0;

    const rows = await db.getAllAsync<WorkoutRow>(
      `SELECT * FROM workouts WHERE ${where}
       ORDER BY performed_at DESC, id DESC
       LIMIT ? OFFSET ?`,
      ...args,
      limit,
      (page - 1) * limit,
    );

    const data: WorkoutListItem[] = [];
    for (const row of rows) {
      const counts = await db.getFirstAsync<{
        set_count: number;
        exercise_count: number;
      }>(
        `SELECT COUNT(*) AS set_count, COUNT(DISTINCT exercise_id) AS exercise_count
         FROM sets WHERE workout_id = ? AND deleted_at IS NULL`,
        row.id,
      );
      data.push({
        ...toWorkout(row),
        exerciseCount: counts?.exercise_count ?? 0,
        setCount: counts?.set_count ?? 0,
      });
    }

    return { data, page, limit, total };
  });
}

export async function getWorkout(id: string): Promise<WorkoutDetail | null> {
  return withDatabase(async (db) => {
    const workout = await readWorkout(db, id);
    if (!workout) {
      return null;
    }
    const sets = await db.getAllAsync<SetRow>(
      `SELECT * FROM sets
       WHERE workout_id = ? AND deleted_at IS NULL
       ORDER BY position ASC, id ASC`,
      id,
    );
    return { ...toWorkout(workout), sets: sets.map(toWorkoutSet) };
  });
}

export async function createWorkout(
  input: CreateWorkoutInput = {},
): Promise<Workout> {
  const created = await withTransaction(async (db) => {
    const now = nowIso();
    const id = newId();
    await db.runAsync(
      `INSERT INTO workouts
        (id, performed_at, finished_at, duration_minutes, notes, updated_at, deleted_at, dirty, synced, rejected)
       VALUES (?, ?, NULL, 0, ?, ?, NULL, 1, 0, 0)`,
      id,
      input.performedAt ? normalizeIso(input.performedAt) : now,
      input.notes ?? null,
      now,
    );
    const row = await readWorkout(db, id);
    if (!row) {
      throw new Error("Workout insert failed");
    }
    return row;
  });
  notifyDataChanged();
  return toWorkout(created);
}

export async function updateWorkout(
  id: string,
  input: UpdateWorkoutInput,
): Promise<Workout> {
  const updated = await withTransaction(async (db) => {
    const existing = await readWorkout(db, id);
    if (!existing) {
      throw new ApiError(404, ["Workout not found"]);
    }
    const performedAt =
      input.performedAt !== undefined
        ? normalizeIso(input.performedAt)
        : existing.performed_at;
    const notes = input.notes !== undefined ? input.notes : existing.notes;
    await db.runAsync(
      `UPDATE workouts
       SET performed_at = ?, notes = ?, updated_at = ?, dirty = 1, rejected = 0
       WHERE id = ?`,
      performedAt,
      notes,
      nowIso(),
      id,
    );
    const row = await readWorkout(db, id);
    if (!row) {
      throw new Error("Workout update failed");
    }
    return row;
  });
  notifyDataChanged();
  return toWorkout(updated);
}

export async function deleteWorkout(id: string): Promise<void> {
  await withTransaction(async (db) => {
    const existing = await readWorkout(db, id);
    if (!existing) {
      throw new ApiError(404, ["Workout not found"]);
    }
    // Sets of a deleted workout disappear with it on every device, so the
    // local rows can always go immediately.
    await db.runAsync("DELETE FROM sets WHERE workout_id = ?", id);
    if (existing.synced === 0) {
      await db.runAsync("DELETE FROM workouts WHERE id = ?", id);
      return;
    }
    const now = nowIso();
    await db.runAsync(
      "UPDATE workouts SET deleted_at = ?, updated_at = ?, dirty = 1, rejected = 0 WHERE id = ?",
      now,
      now,
      id,
    );
  });
  notifyDataChanged();
}

export async function addWorkoutSet(
  workoutId: string,
  input: CreateSetInput,
): Promise<WorkoutSet> {
  const created = await withTransaction(async (db) => {
    const workout = await readWorkout(db, workoutId);
    if (!workout) {
      throw new ApiError(404, ["Workout not found"]);
    }
    const exercise = await db.getFirstAsync<ExerciseLiteRow>(
      "SELECT id, name, tracking_type, archived_at FROM exercises WHERE id = ?",
      input.exerciseId,
    );
    if (!exercise || exercise.archived_at !== null) {
      throw new ApiError(404, ["Exercise not found"]);
    }
    if (exercise.tracking_type === "reps" && input.reps === undefined) {
      throw new ApiError(400, [
        "This exercise tracks reps; provide reps",
      ]);
    }
    if (
      exercise.tracking_type === "duration" &&
      input.durationSeconds === undefined
    ) {
      throw new ApiError(400, [
        "This exercise tracks duration; provide durationSeconds",
      ]);
    }

    const maxRow = await db.getFirstAsync<{ max_position: number | null }>(
      "SELECT MAX(position) AS max_position FROM sets WHERE workout_id = ?",
      workoutId,
    );
    const now = nowIso();
    const id = newId();
    await db.runAsync(
      `INSERT INTO sets
        (id, workout_id, exercise_id, position, reps, duration_seconds, weight_kg, weight_unit, updated_at, deleted_at, dirty, synced, rejected)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 1, 0, 0)`,
      id,
      workoutId,
      input.exerciseId,
      (maxRow?.max_position ?? 0) + 1,
      input.reps ?? null,
      input.durationSeconds ?? null,
      input.weightKg ?? null,
      input.weightUnit === "lbs" ? "lbs" : "kg",
      now,
    );
    return readSet(db, id);
  });
  notifyDataChanged();
  return toWorkoutSet(created);
}

export async function updateWorkoutSet(
  id: string,
  input: UpdateSetInput,
): Promise<WorkoutSet> {
  const updated = await withTransaction(async (db) => {
    const existing = await db.getFirstAsync<SetRow>(
      `SELECT s.* FROM sets s
       JOIN workouts w ON w.id = s.workout_id
       WHERE s.id = ? AND s.deleted_at IS NULL AND w.deleted_at IS NULL`,
      id,
    );
    if (!existing) {
      throw new ApiError(404, ["Set not found"]);
    }
    const exercise = await db.getFirstAsync<{ tracking_type: TrackingType }>(
      "SELECT tracking_type FROM exercises WHERE id = ?",
      existing.exercise_id,
    );
    if (!exercise) {
      throw new ApiError(404, ["Set not found"]);
    }
    if (input.reps !== undefined && exercise.tracking_type !== "reps") {
      throw new ApiError(400, [
        "This exercise tracks duration; reps cannot be set",
      ]);
    }
    if (
      input.durationSeconds !== undefined &&
      exercise.tracking_type !== "duration"
    ) {
      throw new ApiError(400, [
        "This exercise tracks reps; durationSeconds cannot be set",
      ]);
    }

    const reps = input.reps !== undefined ? input.reps : existing.reps;
    const durationSeconds =
      input.durationSeconds !== undefined
        ? input.durationSeconds
        : existing.duration_seconds;
    const weightKg =
      input.weightKg !== undefined ? input.weightKg : existing.weight_kg;
    const weightUnit =
      input.weightUnit !== undefined ? input.weightUnit : existing.weight_unit;

    await db.runAsync(
      `UPDATE sets
       SET reps = ?, duration_seconds = ?, weight_kg = ?, weight_unit = ?, updated_at = ?, dirty = 1, rejected = 0
       WHERE id = ?`,
      reps,
      durationSeconds,
      weightKg,
      weightUnit,
      nowIso(),
      id,
    );
    return readSet(db, id);
  });
  notifyDataChanged();
  return toWorkoutSet(updated);
}

export async function deleteWorkoutSet(id: string): Promise<void> {
  await withTransaction(async (db) => {
    const existing = await db.getFirstAsync<SetRow>(
      `SELECT s.* FROM sets s
       JOIN workouts w ON w.id = s.workout_id
       WHERE s.id = ? AND s.deleted_at IS NULL AND w.deleted_at IS NULL`,
      id,
    );
    if (!existing) {
      throw new ApiError(404, ["Set not found"]);
    }
    if (existing.synced === 0) {
      await db.runAsync("DELETE FROM sets WHERE id = ?", id);
      return;
    }
    const now = nowIso();
    await db.runAsync(
      "UPDATE sets SET deleted_at = ?, updated_at = ?, dirty = 1, rejected = 0 WHERE id = ?",
      now,
      now,
      id,
    );
  });
  notifyDataChanged();
}

async function computeFinishResultWithDb(
  db: SQLiteDatabase,
  workoutId: string,
): Promise<FinishResult | null> {
  const workout = await readWorkout(db, workoutId);
  if (!workout || workout.finished_at === null) {
    return null;
  }

  const sets = await db.getAllAsync<SetRow>(
    `SELECT * FROM sets
     WHERE workout_id = ? AND deleted_at IS NULL
     ORDER BY position ASC, id ASC`,
    workoutId,
  );
  const exercises = await db.getAllAsync<ExerciseLiteRow>(
    "SELECT id, name, tracking_type, archived_at FROM exercises",
  );
  const exerciseById = new Map(exercises.map((row) => [row.id, row]));

  const totals = new Map<
    string,
    { name: string; unit: TrackingType; total: number }
  >();
  for (const set of sets) {
    const exercise = exerciseById.get(set.exercise_id);
    const unit: TrackingType =
      exercise?.tracking_type ?? (set.reps !== null ? "reps" : "duration");
    const value = (unit === "reps" ? set.reps : set.duration_seconds) ?? 0;
    const entry = totals.get(set.exercise_id);
    if (entry) {
      entry.total += value;
    } else {
      totals.set(set.exercise_id, {
        name: exercise?.name ?? "Archived exercise",
        unit,
        total: value,
      });
    }
  }

  const resultExercises: FinishExercise[] = [];
  for (const [exerciseId, entry] of totals) {
    const previousWorkout = await db.getFirstAsync<{ id: string }>(
      `SELECT w.id FROM workouts w
       WHERE w.deleted_at IS NULL
         AND w.finished_at IS NOT NULL
         AND w.id != ?
         AND EXISTS (
           SELECT 1 FROM sets s
           WHERE s.workout_id = w.id
             AND s.exercise_id = ?
             AND s.deleted_at IS NULL
         )
       ORDER BY w.performed_at DESC, w.id DESC
       LIMIT 1`,
      workoutId,
      exerciseId,
    );

    let previousTotal: number | null = null;
    if (previousWorkout) {
      const previousSets = await db.getAllAsync<
        Pick<SetRow, "reps" | "duration_seconds">
      >(
        `SELECT reps, duration_seconds FROM sets
         WHERE workout_id = ? AND exercise_id = ? AND deleted_at IS NULL`,
        previousWorkout.id,
        exerciseId,
      );
      previousTotal = previousSets.reduce(
        (sum, set) =>
          sum +
          ((entry.unit === "reps" ? set.reps : set.duration_seconds) ?? 0),
        0,
      );
    }

    resultExercises.push({
      exerciseId,
      name: entry.name,
      unit: entry.unit,
      previousTotal,
      total: entry.total,
      difference:
        previousTotal === null ? null : entry.total - previousTotal,
    });
  }

  return {
    id: workout.id,
    finishedAt: workout.finished_at,
    durationMinutes: workout.duration_minutes,
    exercises: resultExercises,
  };
}

export async function finishWorkout(
  workoutId: string,
  input: FinishWorkoutInput = {},
): Promise<FinishResult> {
  const result = await withTransaction(async (db) => {
    const workout = await readWorkout(db, workoutId);
    if (!workout) {
      throw new ApiError(404, ["Workout not found"]);
    }

    if (workout.finished_at === null) {
      const finishedAt = input.finishedAt
        ? normalizeIso(input.finishedAt)
        : nowIso();
      if (new Date(finishedAt).getTime() < new Date(workout.performed_at).getTime()) {
        throw new ApiError(400, ["finishedAt must not be before performedAt"]);
      }
      const durationMinutes =
        input.durationMinutes ??
        Math.max(
          0,
          Math.round(
            (new Date(finishedAt).getTime() -
              new Date(workout.performed_at).getTime()) /
              60000,
          ),
        );
      await db.runAsync(
        `UPDATE workouts
         SET finished_at = ?, duration_minutes = ?, updated_at = ?, dirty = 1, rejected = 0
         WHERE id = ?`,
        finishedAt,
        durationMinutes,
        nowIso(),
        workoutId,
      );
    }

    const computed = await computeFinishResultWithDb(db, workoutId);
    if (!computed) {
      throw new Error("Workout finish failed");
    }
    return computed;
  });
  notifyDataChanged();
  return result;
}

export async function computeFinishResult(
  workoutId: string,
): Promise<FinishResult | null> {
  return withDatabase((db) => computeFinishResultWithDb(db, workoutId));
}

function utcDayStart(day: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) {
    return null;
  }
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  );
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function getActivity(
  from: string,
  to: string,
): Promise<ActivityDay[]> {
  const start = utcDayStart(from);
  const end = utcDayStart(to);
  if (!start || !end || start.getTime() > end.getTime()) {
    return [];
  }
  const endExclusive = new Date(end.getTime() + 24 * 60 * 60 * 1000);

  const rows = await withDatabase((db) =>
    db.getAllAsync<{ performed_at: string }>(
      `SELECT performed_at FROM workouts
       WHERE deleted_at IS NULL
         AND finished_at IS NOT NULL
         AND performed_at >= ?
         AND performed_at < ?`,
      start.toISOString(),
      endExclusive.toISOString(),
    ),
  );

  const counts = new Map<string, number>();
  for (const row of rows) {
    const day = row.performed_at.slice(0, 10);
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }

  const days: ActivityDay[] = [];
  for (
    let cursor = start.getTime();
    cursor <= end.getTime();
    cursor += 24 * 60 * 60 * 1000
  ) {
    const date = new Date(cursor).toISOString().slice(0, 10);
    days.push({ date, count: counts.get(date) ?? 0 });
  }
  return days;
}
