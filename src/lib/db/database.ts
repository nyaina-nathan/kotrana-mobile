import * as SQLite from "expo-sqlite";

import { migrateDatabase } from "@/lib/db/schema";

let currentUserId: string | null = null;
let database: SQLite.SQLiteDatabase | null = null;
let queue: Promise<unknown> = Promise.resolve();

/**
 * Serialize every database operation. SQLite transactions on a single
 * connection cannot safely interleave, and local queries are fast enough that
 * a simple FIFO queue is the simplest correct option.
 */
function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function openDatabaseForUser(userId: string): Promise<void> {
  return enqueue(async () => {
    if (currentUserId === userId && database !== null) {
      return;
    }
    if (database !== null) {
      const previous = database;
      database = null;
      currentUserId = null;
      await previous.closeAsync().catch(() => undefined);
    }
    const opened = await SQLite.openDatabaseAsync(`kotrana-${userId}.db`);
    try {
      await migrateDatabase(opened);
    } catch (error) {
      await opened.closeAsync().catch(() => undefined);
      throw error;
    }
    database = opened;
    currentUserId = userId;
  });
}

export function withDatabase<T>(
  task: (db: SQLite.SQLiteDatabase) => Promise<T>,
): Promise<T> {
  return enqueue(async () => {
    if (!database) {
      throw new Error("Local database is not open");
    }
    return task(database);
  });
}

export function withTransaction<T>(
  task: (db: SQLite.SQLiteDatabase) => Promise<T>,
): Promise<T> {
  return withDatabase(async (db) => {
    let result: T | undefined;
    await db.withTransactionAsync(async () => {
      result = await task(db);
    });
    return result as T;
  });
}
