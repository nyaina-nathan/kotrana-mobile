import { notifyDataChanged } from "@/lib/data/data-version";
import {
  ApiError,
  type CreateExerciseInput,
  type Exercise,
  type TrackingType,
  type UpdateExerciseInput,
} from "@/lib/api";
import { withDatabase, withTransaction } from "@/lib/db/database";
import { newId, nowIso } from "@/lib/db/util";

export type ExerciseRow = {
  id: string;
  name: string;
  tracking_type: TrackingType;
  is_custom: number;
  archived_at: string | null;
  updated_at: string;
  dirty: number;
  synced: number;
  rejected: number;
};

export function toExercise(row: ExerciseRow): Exercise {
  return {
    id: row.id,
    name: row.name,
    trackingType: row.tracking_type,
    isCustom: row.is_custom === 1,
  };
}

export async function listExercises(): Promise<Exercise[]> {
  const rows = await withDatabase((db) =>
    db.getAllAsync<ExerciseRow>(
      "SELECT * FROM exercises WHERE archived_at IS NULL ORDER BY name COLLATE NOCASE ASC, id ASC",
    ),
  );
  return rows.map(toExercise);
}

export async function createExercise(
  input: CreateExerciseInput,
): Promise<Exercise> {
  const name = input.name.trim();
  const created = await withTransaction(async (db) => {
    // The server's unique index covers archived custom exercises too.
    const duplicate = await db.getFirstAsync<{ id: string }>(
      "SELECT id FROM exercises WHERE is_custom = 1 AND lower(name) = lower(?)",
      name,
    );
    if (duplicate) {
      throw new ApiError(409, ["Exercise already exists"]);
    }

    const now = nowIso();
    const id = newId();
    await db.runAsync(
      `INSERT INTO exercises
        (id, name, tracking_type, is_custom, archived_at, updated_at, dirty, synced, rejected)
       VALUES (?, ?, ?, 1, NULL, ?, 1, 0, 0)`,
      id,
      name,
      input.trackingType,
      now,
    );
    const row = await db.getFirstAsync<ExerciseRow>(
      "SELECT * FROM exercises WHERE id = ?",
      id,
    );
    if (!row) {
      throw new Error("Exercise insert failed");
    }
    return row;
  });
  notifyDataChanged();
  return toExercise(created);
}

export async function updateExercise(
  id: string,
  input: UpdateExerciseInput,
): Promise<Exercise> {
  const name = input.name.trim();
  const updated = await withTransaction(async (db) => {
    const existing = await db.getFirstAsync<ExerciseRow>(
      "SELECT * FROM exercises WHERE id = ?",
      id,
    );
    if (!existing || existing.archived_at !== null) {
      throw new ApiError(404, ["Exercise not found"]);
    }
    if (existing.is_custom === 0) {
      throw new ApiError(400, ["Built-in exercises cannot be renamed"]);
    }
    const duplicate = await db.getFirstAsync<{ id: string }>(
      "SELECT id FROM exercises WHERE is_custom = 1 AND lower(name) = lower(?) AND id != ?",
      name,
      id,
    );
    if (duplicate) {
      throw new ApiError(409, ["Exercise already exists"]);
    }

    await db.runAsync(
      "UPDATE exercises SET name = ?, updated_at = ?, dirty = 1, rejected = 0 WHERE id = ?",
      name,
      nowIso(),
      id,
    );
    const row = await db.getFirstAsync<ExerciseRow>(
      "SELECT * FROM exercises WHERE id = ?",
      id,
    );
    if (!row) {
      throw new Error("Exercise update failed");
    }
    return row;
  });
  notifyDataChanged();
  return toExercise(updated);
}

export async function deleteExercise(id: string): Promise<void> {
  await withTransaction(async (db) => {
    const existing = await db.getFirstAsync<ExerciseRow>(
      "SELECT * FROM exercises WHERE id = ?",
      id,
    );
    if (!existing || existing.archived_at !== null) {
      throw new ApiError(404, ["Exercise not found"]);
    }
    if (existing.is_custom === 0) {
      throw new ApiError(400, ["Built-in exercises cannot be archived"]);
    }

    if (existing.synced === 0) {
      await db.runAsync("DELETE FROM exercises WHERE id = ?", id);
      return;
    }
    const now = nowIso();
    await db.runAsync(
      "UPDATE exercises SET archived_at = ?, updated_at = ?, dirty = 1, rejected = 0 WHERE id = ?",
      now,
      now,
      id,
    );
  });
  notifyDataChanged();
}
