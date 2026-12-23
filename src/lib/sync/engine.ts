import type { SQLiteDatabase } from "expo-sqlite";

import { notifyDataChanged } from "@/lib/data/data-version";
import { ApiError, NetworkError, type TrackingType } from "@/lib/api";
import type { BodyWeightRow } from "@/lib/db/body-weights";
import { withDatabase, withTransaction } from "@/lib/db/database";
import type { ExerciseRow } from "@/lib/db/exercises";
import type { SplitRow } from "@/lib/db/splits";
import { normalizeIso, nowIso } from "@/lib/db/util";
import type { SetRow, WorkoutRow } from "@/lib/db/workouts";
import { syncRequest } from "@/lib/sync/api";
import { notifySessionExpired } from "@/lib/sync/session-events";
import {
  getSyncState,
  updateSyncState,
} from "@/lib/sync/sync-state";
import type {
  SyncBuiltinExercise,
  SyncPullChange,
  SyncPushChange,
  SyncResponse,
} from "@/lib/sync/types";

const SYNC_BATCH_LIMIT = 200;
const MAX_LOOP_ITERATIONS = 50;

type Pushable = {
  key: string;
  change: SyncPushChange;
};

function changeKey(entity: string, id: string): string {
  return `${entity}:${id}`;
}

async function getCursor(): Promise<number> {
  const row = await withDatabase((db) =>
    db.getFirstAsync<{ value: string | null }>(
      "SELECT value FROM sync_meta WHERE key = 'cursor'",
    ),
  );
  const value = row?.value ? Number(row.value) : 0;
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

async function setMeta(key: string, value: string): Promise<void> {
  await withDatabase((db) =>
    db.runAsync(
      `INSERT INTO sync_meta (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      key,
      value,
    ),
  );
}

export async function countPendingChanges(): Promise<number> {
  return withDatabase(async (db) => {
    const row = await db.getFirstAsync<{ count: number }>(
      `SELECT
        (SELECT COUNT(*) FROM exercises WHERE dirty = 1 AND is_custom = 1) +
        (SELECT COUNT(*) FROM splits WHERE dirty = 1) +
        (SELECT COUNT(*) FROM workouts WHERE dirty = 1) +
        (SELECT COUNT(*) FROM sets WHERE dirty = 1) +
        (SELECT COUNT(*) FROM body_weights WHERE dirty = 1) AS count`,
    );
    return row?.count ?? 0;
  });
}

function exerciseChange(row: ExerciseRow): SyncPushChange | null {
  if (row.is_custom === 0) {
    return null;
  }
  if (row.archived_at !== null) {
    return { entity: "exercise", id: row.id, op: "delete", data: null };
  }
  return {
    entity: "exercise",
    id: row.id,
    op: "upsert",
    data: {
      name: row.name,
      trackingType: row.tracking_type,
    },
  };
}

function splitChange(row: SplitRow): SyncPushChange {
  if (row.deleted_at !== null) {
    return { entity: "split", id: row.id, op: "delete", data: null };
  }
  return {
    entity: "split",
    id: row.id,
    op: "upsert",
    data: {
      name: row.name,
      days: JSON.parse(row.days) as unknown,
      isActive: row.is_active === 1,
      createdAt: row.created_at,
    },
  };
}

function workoutChange(row: WorkoutRow): SyncPushChange {
  if (row.deleted_at !== null) {
    return { entity: "workout", id: row.id, op: "delete", data: null };
  }
  return {
    entity: "workout",
    id: row.id,
    op: "upsert",
    data: {
      performedAt: row.performed_at,
      finishedAt: row.finished_at,
      durationMinutes: row.duration_minutes,
      notes: row.notes,
    },
  };
}

function setChange(row: SetRow): SyncPushChange {
  if (row.deleted_at !== null) {
    return { entity: "set", id: row.id, op: "delete", data: null };
  }
  return {
    entity: "set",
    id: row.id,
    op: "upsert",
    data: {
      workoutId: row.workout_id,
      exerciseId: row.exercise_id,
      position: row.position,
      reps: row.reps,
      durationSeconds: row.duration_seconds,
      weightKg: row.weight_kg,
      weightUnit: row.weight_unit,
    },
  };
}

function bodyWeightChange(row: BodyWeightRow): SyncPushChange {
  return {
    entity: "bodyWeight",
    id: row.id,
    op: "upsert",
    data: {
      weightKg: row.weight_kg,
      measuredOn: row.measured_on,
      createdAt: row.created_at,
    },
  };
}

async function collectDirtyChanges(): Promise<Pushable[]> {
  return withDatabase(async (db) => {
    const result: Pushable[] = [];

    const exercises = await db.getAllAsync<ExerciseRow>(
      "SELECT * FROM exercises WHERE dirty = 1 AND is_custom = 1 ORDER BY updated_at ASC, id ASC",
    );
    for (const row of exercises) {
      const change = exerciseChange(row);
      if (change) {
        result.push({ key: changeKey(change.entity, change.id), change });
      }
    }

    const splits = await db.getAllAsync<SplitRow>(
      "SELECT * FROM splits WHERE dirty = 1 ORDER BY updated_at ASC, id ASC",
    );
    for (const row of splits) {
      const change = splitChange(row);
      result.push({ key: changeKey(change.entity, change.id), change });
    }

    const workouts = await db.getAllAsync<WorkoutRow>(
      "SELECT * FROM workouts WHERE dirty = 1 ORDER BY updated_at ASC, id ASC",
    );
    for (const row of workouts) {
      const change = workoutChange(row);
      result.push({ key: changeKey(change.entity, change.id), change });
    }

    const sets = await db.getAllAsync<SetRow>(
      "SELECT * FROM sets WHERE dirty = 1 ORDER BY updated_at ASC, id ASC",
    );
    for (const row of sets) {
      const change = setChange(row);
      result.push({ key: changeKey(change.entity, change.id), change });
    }

    const bodyWeights = await db.getAllAsync<BodyWeightRow>(
      "SELECT * FROM body_weights WHERE dirty = 1 ORDER BY created_at ASC, id ASC",
    );
    for (const row of bodyWeights) {
      const change = bodyWeightChange(row);
      result.push({ key: changeKey(change.entity, change.id), change });
    }

    return result;
  });
}

function asString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

async function applyExerciseChange(
  db: SQLiteDatabase,
  change: SyncPullChange,
  acceptedPush: boolean,
): Promise<void> {
  const existing = await db.getFirstAsync<ExerciseRow>(
    "SELECT * FROM exercises WHERE id = ?",
    change.id,
  );
  if (existing && existing.dirty === 1 && !acceptedPush) {
    return;
  }

  if (change.op === "delete") {
    if (!existing) {
      return;
    }
    const now = nowIso();
    await db.runAsync(
      `UPDATE exercises
       SET archived_at = COALESCE(archived_at, ?), updated_at = ?, dirty = 0, synced = 1, rejected = 0
       WHERE id = ?`,
      now,
      now,
      change.id,
    );
    return;
  }

  const data = change.data;
  if (!data) {
    return;
  }
  const name = asString(data.name);
  const trackingType = asString(data.trackingType) as TrackingType | null;
  if (
    !name ||
    (trackingType !== "reps" && trackingType !== "duration")
  ) {
    return;
  }
  const isCustom =
    typeof data.isCustom === "boolean"
      ? data.isCustom
        ? 1
        : 0
      : (existing?.is_custom ?? 1);
  const archivedAt =
    typeof data.archivedAt === "string"
      ? normalizeIso(data.archivedAt)
      : null;
  const updatedAt =
    typeof data.updatedAt === "string"
      ? normalizeIso(data.updatedAt)
      : nowIso();

  await db.runAsync(
    `INSERT INTO exercises
      (id, name, tracking_type, is_custom, archived_at, updated_at, dirty, synced, rejected)
     VALUES (?, ?, ?, ?, ?, ?, 0, 1, 0)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       tracking_type = excluded.tracking_type,
       is_custom = excluded.is_custom,
       archived_at = excluded.archived_at,
       updated_at = excluded.updated_at,
       dirty = 0,
       synced = 1,
       rejected = 0`,
    change.id,
    name,
    trackingType,
    isCustom,
    archivedAt,
    updatedAt,
  );
}

async function applySplitChange(
  db: SQLiteDatabase,
  change: SyncPullChange,
  acceptedPush: boolean,
): Promise<void> {
  const existing = await db.getFirstAsync<SplitRow>(
    "SELECT * FROM splits WHERE id = ?",
    change.id,
  );
  if (existing && existing.dirty === 1 && !acceptedPush) {
    return;
  }

  if (change.op === "delete") {
    if (existing) {
      await db.runAsync("DELETE FROM splits WHERE id = ?", change.id);
    }
    return;
  }

  const data = change.data;
  if (!data) {
    return;
  }
  const name = asString(data.name);
  if (!name || !data.days || typeof data.days !== "object") {
    return;
  }
  const isActive = data.isActive === true ? 1 : 0;
  const createdAt =
    typeof data.createdAt === "string"
      ? normalizeIso(data.createdAt)
      : (existing?.created_at ?? nowIso());
  const updatedAt =
    typeof data.updatedAt === "string"
      ? normalizeIso(data.updatedAt)
      : nowIso();

  await db.runAsync(
    `INSERT INTO splits
      (id, name, days, is_active, created_at, updated_at, deleted_at, dirty, synced, rejected)
     VALUES (?, ?, ?, ?, ?, ?, NULL, 0, 1, 0)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       days = excluded.days,
       is_active = excluded.is_active,
       created_at = excluded.created_at,
       updated_at = excluded.updated_at,
       deleted_at = NULL,
       dirty = 0,
       synced = 1,
       rejected = 0`,
    change.id,
    name,
    JSON.stringify(data.days),
    isActive,
    createdAt,
    updatedAt,
  );
}

async function clearActiveWorkoutIfMatching(
  db: SQLiteDatabase,
  workoutId: string,
): Promise<void> {
  const row = await db.getFirstAsync<{ state: string }>(
    "SELECT state FROM active_workout WHERE id = 1",
  );
  if (!row) {
    return;
  }
  try {
    const parsed = JSON.parse(row.state) as { workoutId?: unknown };
    if (parsed.workoutId === workoutId) {
      await db.runAsync("DELETE FROM active_workout WHERE id = 1");
    }
  } catch {
    await db.runAsync("DELETE FROM active_workout WHERE id = 1");
  }
}

async function applyWorkoutChange(
  db: SQLiteDatabase,
  change: SyncPullChange,
  acceptedPush: boolean,
): Promise<void> {
  const existing = await db.getFirstAsync<WorkoutRow>(
    "SELECT * FROM workouts WHERE id = ?",
    change.id,
  );
  if (existing && existing.dirty === 1 && !acceptedPush) {
    return;
  }

  if (change.op === "delete") {
    await db.runAsync("DELETE FROM sets WHERE workout_id = ?", change.id);
    if (existing) {
      await db.runAsync("DELETE FROM workouts WHERE id = ?", change.id);
    }
    await clearActiveWorkoutIfMatching(db, change.id);
    return;
  }

  const data = change.data;
  if (!data) {
    return;
  }
  const performedAtRaw = asString(data.performedAt);
  if (!performedAtRaw) {
    return;
  }
  const performedAt = normalizeIso(performedAtRaw);
  const finishedAtRaw = asString(data.finishedAt);
  const finishedAt = finishedAtRaw ? normalizeIso(finishedAtRaw) : null;
  const durationMinutes = Math.max(0, asNumber(data.durationMinutes) ?? 0);
  const notes = asString(data.notes);
  const updatedAt =
    typeof data.updatedAt === "string"
      ? normalizeIso(data.updatedAt)
      : nowIso();

  await db.runAsync(
    `INSERT INTO workouts
      (id, performed_at, finished_at, duration_minutes, notes, updated_at, deleted_at, dirty, synced, rejected)
     VALUES (?, ?, ?, ?, ?, ?, NULL, 0, 1, 0)
     ON CONFLICT(id) DO UPDATE SET
       performed_at = excluded.performed_at,
       finished_at = excluded.finished_at,
       duration_minutes = excluded.duration_minutes,
       notes = excluded.notes,
       updated_at = excluded.updated_at,
       deleted_at = NULL,
       dirty = 0,
       synced = 1,
       rejected = 0`,
    change.id,
    performedAt,
    finishedAt,
    durationMinutes,
    notes,
    updatedAt,
  );
}

async function applySetChange(
  db: SQLiteDatabase,
  change: SyncPullChange,
  acceptedPush: boolean,
): Promise<void> {
  const existing = await db.getFirstAsync<SetRow>(
    "SELECT * FROM sets WHERE id = ?",
    change.id,
  );
  if (existing && existing.dirty === 1 && !acceptedPush) {
    return;
  }

  if (change.op === "delete") {
    if (existing) {
      await db.runAsync("DELETE FROM sets WHERE id = ?", change.id);
    }
    return;
  }

  const data = change.data;
  if (!data) {
    return;
  }
  const workoutId = asString(data.workoutId);
  const exerciseId = asString(data.exerciseId);
  const position = asNumber(data.position);
  if (!workoutId || !exerciseId || position === null) {
    return;
  }
  const reps = asNumber(data.reps);
  const durationSeconds = asNumber(data.durationSeconds);
  const weightKg = asNumber(data.weightKg);
  const weightUnit: "kg" | "lbs" =
    data.weightUnit === "lbs"
      ? "lbs"
      : data.weightUnit === "kg"
        ? "kg"
        : existing?.weight_unit === "lbs"
          ? "lbs"
          : "kg";
  const updatedAt =
    typeof data.updatedAt === "string"
      ? normalizeIso(data.updatedAt)
      : nowIso();

  await db.runAsync(
    `INSERT INTO sets
      (id, workout_id, exercise_id, position, reps, duration_seconds, weight_kg, weight_unit, updated_at, deleted_at, dirty, synced, rejected)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 0, 1, 0)
     ON CONFLICT(id) DO UPDATE SET
       workout_id = excluded.workout_id,
       exercise_id = excluded.exercise_id,
       position = excluded.position,
       reps = excluded.reps,
       duration_seconds = excluded.duration_seconds,
       weight_kg = excluded.weight_kg,
       weight_unit = excluded.weight_unit,
       updated_at = excluded.updated_at,
       deleted_at = NULL,
       dirty = 0,
       synced = 1,
       rejected = 0`,
    change.id,
    workoutId,
    exerciseId,
    position,
    reps,
    durationSeconds,
    weightKg,
    weightUnit,
    updatedAt,
  );
}

async function applyBodyWeightChange(
  db: SQLiteDatabase,
  change: SyncPullChange,
  acceptedPush: boolean,
): Promise<void> {
  if (change.op !== "upsert") {
    return;
  }
  const existing = await db.getFirstAsync<BodyWeightRow>(
    "SELECT * FROM body_weights WHERE id = ?",
    change.id,
  );
  if (existing && existing.dirty === 1 && !acceptedPush) {
    return;
  }

  const data = change.data;
  if (!data) {
    return;
  }
  const weightKg = asNumber(data.weightKg);
  const measuredOn = asString(data.measuredOn);
  if (
    weightKg === null ||
    weightKg <= 0 ||
    !measuredOn ||
    !/^\d{4}-\d{2}-\d{2}$/.test(measuredOn)
  ) {
    return;
  }
  const createdAt =
    typeof data.createdAt === "string"
      ? normalizeIso(data.createdAt)
      : (existing?.created_at ?? nowIso());

  await db.runAsync(
    `INSERT INTO body_weights
      (id, weight_kg, measured_on, created_at, dirty, synced, rejected)
     VALUES (?, ?, ?, ?, 0, 1, 0)
     ON CONFLICT(id) DO UPDATE SET
       weight_kg = excluded.weight_kg,
       measured_on = excluded.measured_on,
       created_at = excluded.created_at,
       dirty = 0,
       synced = 1,
       rejected = 0`,
    change.id,
    Math.round(weightKg * 1000) / 1000,
    measuredOn,
    createdAt,
  );
}

async function applyBuiltinExercises(
  db: SQLiteDatabase,
  builtins: SyncBuiltinExercise[],
): Promise<void> {
  for (const exercise of builtins) {
    if (
      !exercise ||
      typeof exercise.id !== "string" ||
      typeof exercise.name !== "string" ||
      (exercise.trackingType !== "reps" &&
        exercise.trackingType !== "duration")
    ) {
      continue;
    }
    const existing = await db.getFirstAsync<ExerciseRow>(
      "SELECT * FROM exercises WHERE id = ?",
      exercise.id,
    );
    // Never clobber an unexpected local row that is still waiting to sync.
    if (existing && existing.dirty === 1) {
      continue;
    }
    await db.runAsync(
      `INSERT INTO exercises
        (id, name, tracking_type, is_custom, archived_at, updated_at, dirty, synced, rejected)
       VALUES (?, ?, ?, 0, NULL, ?, 0, 1, 0)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         tracking_type = excluded.tracking_type,
         is_custom = 0,
         archived_at = NULL,
         dirty = 0,
         synced = 1,
         rejected = 0`,
      exercise.id,
      exercise.name,
      exercise.trackingType,
      nowIso(),
    );
  }
}

async function finalizeAcceptedRow(
  db: SQLiteDatabase,
  entity: string,
  id: string,
): Promise<void> {
  if (entity === "exercise") {
    await db.runAsync(
      "UPDATE exercises SET dirty = 0, synced = 1, rejected = 0 WHERE id = ? AND dirty = 1",
      id,
    );
    return;
  }
  if (entity === "split") {
    const row = await db.getFirstAsync<SplitRow>(
      "SELECT * FROM splits WHERE id = ? AND dirty = 1",
      id,
    );
    if (!row) {
      return;
    }
    if (row.deleted_at !== null) {
      await db.runAsync("DELETE FROM splits WHERE id = ?", id);
    } else {
      await db.runAsync(
        "UPDATE splits SET dirty = 0, synced = 1, rejected = 0 WHERE id = ?",
        id,
      );
    }
    return;
  }
  if (entity === "workout") {
    const row = await db.getFirstAsync<WorkoutRow>(
      "SELECT * FROM workouts WHERE id = ? AND dirty = 1",
      id,
    );
    if (!row) {
      return;
    }
    if (row.deleted_at !== null) {
      await db.runAsync("DELETE FROM sets WHERE workout_id = ?", id);
      await db.runAsync("DELETE FROM workouts WHERE id = ?", id);
      await clearActiveWorkoutIfMatching(db, id);
    } else {
      await db.runAsync(
        "UPDATE workouts SET dirty = 0, synced = 1, rejected = 0 WHERE id = ?",
        id,
      );
    }
    return;
  }
  if (entity === "set") {
    const row = await db.getFirstAsync<SetRow>(
      "SELECT * FROM sets WHERE id = ? AND dirty = 1",
      id,
    );
    if (!row) {
      return;
    }
    if (row.deleted_at !== null) {
      await db.runAsync("DELETE FROM sets WHERE id = ?", id);
    } else {
      await db.runAsync(
        "UPDATE sets SET dirty = 0, synced = 1, rejected = 0 WHERE id = ?",
        id,
      );
    }
    return;
  }
  if (entity === "bodyWeight") {
    await db.runAsync(
      "UPDATE body_weights SET dirty = 0, synced = 1, rejected = 0 WHERE id = ? AND dirty = 1",
      id,
    );
  }
}

async function applySyncResponse(
  baselineCursor: number,
  response: SyncResponse,
  acceptedKeys: Set<string>,
  rejectedKeys: Set<string>,
): Promise<void> {
  await withTransaction(async (db) => {
    if (Array.isArray(response.builtinExercises)) {
      await applyBuiltinExercises(db, response.builtinExercises);
    }

    const changes = [...response.changes].sort((a, b) => a.seq - b.seq);
    for (const change of changes) {
      const key = changeKey(change.entity, change.id);
      const acceptedPush = acceptedKeys.has(key) && !rejectedKeys.has(key);
      switch (change.entity) {
        case "exercise":
          await applyExerciseChange(db, change, acceptedPush);
          break;
        case "split":
          await applySplitChange(db, change, acceptedPush);
          break;
        case "workout":
          await applyWorkoutChange(db, change, acceptedPush);
          break;
        case "set":
          await applySetChange(db, change, acceptedPush);
          break;
        case "bodyWeight":
          await applyBodyWeightChange(db, change, acceptedPush);
          break;
      }
    }

    for (const rejected of response.rejected) {
      const table =
        rejected.entity === "exercise"
          ? "exercises"
          : rejected.entity === "split"
            ? "splits"
            : rejected.entity === "workout"
              ? "workouts"
              : rejected.entity === "bodyWeight"
                ? "body_weights"
                : "sets";
      await db.runAsync(
        `UPDATE ${table} SET dirty = 0, rejected = 1 WHERE id = ?`,
        rejected.id,
      );
      if (__DEV__) {
        console.warn(
          `[sync] rejected ${rejected.entity}:${rejected.id} (${rejected.code}): ${rejected.message}`,
        );
      }
    }

    // Accepted changes that the server treated as a no-op (for example
    // deleting an already-deleted row) have no pull entry; settle them here.
    for (const key of acceptedKeys) {
      if (rejectedKeys.has(key)) {
        continue;
      }
      const separator = key.indexOf(":");
      if (separator <= 0) {
        continue;
      }
      await finalizeAcceptedRow(
        db,
        key.slice(0, separator),
        key.slice(separator + 1),
      );
    }

    const nextCursor =
      typeof response.cursor === "number" && response.cursor >= 0
        ? Math.max(baselineCursor, response.cursor)
        : baselineCursor;
    await db.runAsync(
      `INSERT INTO sync_meta (key, value) VALUES ('cursor', ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      String(nextCursor),
    );
  });
  notifyDataChanged();
}

function describeSyncError(error: unknown): string {
  if (error instanceof ApiError && error.status >= 500) {
    return "The server isn't responding right now.";
  }
  return "Couldn't sync your changes.";
}

async function refreshPendingAfterError(): Promise<void> {
  try {
    const pending = await countPendingChanges();
    updateSyncState({ pending });
  } catch {
    // Keep the previous pending count.
  }
}

async function runSyncLoop(): Promise<void> {
  updateSyncState({ status: "syncing", error: null });
  try {
    for (let iteration = 0; iteration < MAX_LOOP_ITERATIONS; iteration += 1) {
      const cursor = await getCursor();
      const dirty = await collectDirtyChanges();
      const batch = dirty.slice(0, SYNC_BATCH_LIMIT);
      const batchKeys = new Set(batch.map((item) => item.key));

      const response = await syncRequest({
        cursor,
        changes: batch.map((item) => item.change),
      });

      const rejectedKeys = new Set(
        response.rejected.map((item) => changeKey(item.entity, item.id)),
      );
      const acceptedKeys = Array.isArray(response.accepted)
        ? new Set(
            response.accepted.map((item) =>
              changeKey(item.entity, item.id),
            ),
          )
        : new Set(
            [...batchKeys].filter((key) => !rejectedKeys.has(key)),
          );

      await applySyncResponse(cursor, response, acceptedKeys, rejectedKeys);

      const pending = await countPendingChanges();
      updateSyncState({ pending, status: "syncing" });

      const pushedEverything = dirty.length <= SYNC_BATCH_LIMIT;
      if (pushedEverything && !response.hasMore && pending === 0) {
        break;
      }
    }

    const syncedAt = nowIso();
    await setMeta("last_synced_at", syncedAt);
    const pending = await countPendingChanges();
    updateSyncState({
      status: "idle",
      pending,
      lastSyncedAt: syncedAt,
      error: null,
    });
  } catch (error) {
    await refreshPendingAfterError();
    if (error instanceof NetworkError) {
      updateSyncState({ status: "offline", error: null });
      return;
    }
    if (error instanceof ApiError && error.status === 401) {
      updateSyncState({
        status: "needs-reauth",
        error: "Your session expired. Sign in again to sync your changes.",
      });
      notifySessionExpired();
      return;
    }
    if (__DEV__) {
      console.warn("[sync] failed", error);
    }
    updateSyncState({ status: "error", error: describeSyncError(error) });
  }
}

let running: Promise<void> | null = null;
let rerunRequested = false;

/** Run a sync cycle (single-flight). Concurrent calls join the running cycle. */
export function triggerSync(): Promise<void> {
  if (running) {
    rerunRequested = true;
    return running;
  }
  running = (async () => {
    try {
      await runSyncLoop();
    } finally {
      running = null;
      if (rerunRequested) {
        rerunRequested = false;
        void triggerSync();
      }
    }
  })();
  return running;
}

export function hasPendingChanges(): Promise<boolean> {
  return countPendingChanges().then((count) => count > 0);
}

export function isSyncing(): boolean {
  return getSyncState().status === "syncing";
}
