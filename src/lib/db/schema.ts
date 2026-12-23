import type { SQLiteDatabase } from "expo-sqlite";

const DATABASE_VERSION = 4;

const MIGRATION_1 = `
CREATE TABLE IF NOT EXISTS splits (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  days TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  dirty INTEGER NOT NULL DEFAULT 0,
  synced INTEGER NOT NULL DEFAULT 0,
  rejected INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS exercises (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  tracking_type TEXT NOT NULL,
  is_custom INTEGER NOT NULL DEFAULT 0,
  archived_at TEXT,
  updated_at TEXT NOT NULL,
  dirty INTEGER NOT NULL DEFAULT 0,
  synced INTEGER NOT NULL DEFAULT 0,
  rejected INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS workouts (
  id TEXT PRIMARY KEY NOT NULL,
  performed_at TEXT NOT NULL,
  finished_at TEXT,
  duration_minutes INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  dirty INTEGER NOT NULL DEFAULT 0,
  synced INTEGER NOT NULL DEFAULT 0,
  rejected INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS workouts_performed_at_idx ON workouts (performed_at DESC, id DESC);

CREATE TABLE IF NOT EXISTS sets (
  id TEXT PRIMARY KEY NOT NULL,
  workout_id TEXT NOT NULL,
  exercise_id TEXT NOT NULL,
  position INTEGER NOT NULL,
  reps INTEGER,
  duration_seconds INTEGER,
  weight_kg REAL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  dirty INTEGER NOT NULL DEFAULT 0,
  synced INTEGER NOT NULL DEFAULT 0,
  rejected INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS sets_workout_idx ON sets (workout_id, position);

CREATE TABLE IF NOT EXISTS active_workout (
  id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
  state TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_meta (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT
);
`;

const MIGRATION_2 = `
ALTER TABLE sets ADD COLUMN weight_unit TEXT NOT NULL DEFAULT 'kg';
`;

const MIGRATION_3 = `
CREATE TABLE IF NOT EXISTS body_weights (
  id TEXT PRIMARY KEY NOT NULL,
  weight_kg REAL NOT NULL,
  measured_on TEXT NOT NULL,
  created_at TEXT NOT NULL,
  dirty INTEGER NOT NULL DEFAULT 0,
  synced INTEGER NOT NULL DEFAULT 0,
  rejected INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS body_weights_measured_idx
  ON body_weights (measured_on DESC, created_at DESC, id DESC);
`;

const MIGRATION_4 = `
DELETE FROM exercises;
DELETE FROM sets;
DELETE FROM workouts;
DELETE FROM active_workout;
DELETE FROM sync_meta;
DELETE FROM splits;
DELETE FROM body_weights;
`;

async function hasSetWeightUnitColumn(db: SQLiteDatabase): Promise<boolean> {
  const columns = await db.getAllAsync<{ name: string }>(
    "PRAGMA table_info(sets)",
  );
  return columns.some((column) => column.name === "weight_unit");
}

async function ensureSetWeightUnitColumn(db: SQLiteDatabase): Promise<void> {
  if (!(await hasSetWeightUnitColumn(db))) {
    await db.execAsync(MIGRATION_2);
  }
}

export async function migrateDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  const row = await db.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version",
  );
  let version = row?.user_version ?? 0;

  if (version < 1) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATION_1);
      await db.execAsync("PRAGMA user_version = 1");
    });
    version = 1;
  }

  if (version < 2) {
    await db.withTransactionAsync(async () => {
      await ensureSetWeightUnitColumn(db);
      await db.execAsync("PRAGMA user_version = 2");
    });
    version = 2;
  }

  if (version < 3) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATION_3);
      await db.execAsync("PRAGMA user_version = 3");
    });
    version = 3;
  }

  if (version < 4) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATION_4);
      await db.execAsync("PRAGMA user_version = 4");
    });
    version = 4;
  }

  // Repair schema/version drift (for example a dev reload that set the version
  // before the column migration ran, or vice versa).
  const columns = await db.getAllAsync<{ name: string }>(
    "PRAGMA table_info(sets)",
  );
  if (columns.length === 0) {
    await db.execAsync(MIGRATION_1);
  }
  await ensureSetWeightUnitColumn(db);
  await db.execAsync(MIGRATION_3);

  if (version !== DATABASE_VERSION) {
    await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
  }
}
