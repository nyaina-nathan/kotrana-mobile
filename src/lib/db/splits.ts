import { notifyDataChanged } from "@/lib/data/data-version";
import { ApiError, type CreateSplitInput, type Split, type SplitDays, type UpdateSplitInput } from "@/lib/api";
import { withDatabase, withTransaction } from "@/lib/db/database";
import { newId, nowIso } from "@/lib/db/util";

export type SplitRow = {
  id: string;
  name: string;
  days: string;
  is_active: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  dirty: number;
  synced: number;
  rejected: number;
};

export function toSplit(row: SplitRow): Split {
  return {
    id: row.id,
    name: row.name,
    days: JSON.parse(row.days) as SplitDays,
    isActive: row.is_active === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listSplits(): Promise<Split[]> {
  const rows = await withDatabase((db) =>
    db.getAllAsync<SplitRow>(
      "SELECT * FROM splits WHERE deleted_at IS NULL ORDER BY created_at ASC, id ASC",
    ),
  );
  return rows.map(toSplit);
}

export async function createSplit(input: CreateSplitInput): Promise<Split> {
  const name = input.name.trim();
  const created = await withTransaction(async (db) => {
    const duplicate = await db.getFirstAsync<{ id: string }>(
      "SELECT id FROM splits WHERE deleted_at IS NULL AND lower(name) = lower(?)",
      name,
    );
    if (duplicate) {
      throw new ApiError(409, ["Split name already exists"]);
    }

    const now = nowIso();
    const id = newId();
    const isActive = input.isActive === true;

    if (isActive) {
      await db.runAsync(
        "UPDATE splits SET is_active = 0, updated_at = ?, dirty = 1, rejected = 0 WHERE is_active = 1 AND deleted_at IS NULL",
        now,
      );
    }

    await db.runAsync(
      `INSERT INTO splits
        (id, name, days, is_active, created_at, updated_at, deleted_at, dirty, synced, rejected)
       VALUES (?, ?, ?, ?, ?, ?, NULL, 1, 0, 0)`,
      id,
      name,
      JSON.stringify(input.days),
      isActive ? 1 : 0,
      now,
      now,
    );

    const row = await db.getFirstAsync<SplitRow>(
      "SELECT * FROM splits WHERE id = ?",
      id,
    );
    if (!row) {
      throw new Error("Split insert failed");
    }
    return row;
  });
  notifyDataChanged();
  return toSplit(created);
}

export async function updateSplit(
  id: string,
  input: UpdateSplitInput,
): Promise<Split> {
  const updated = await withTransaction(async (db) => {
    const existing = await db.getFirstAsync<SplitRow>(
      "SELECT * FROM splits WHERE id = ? AND deleted_at IS NULL",
      id,
    );
    if (!existing) {
      throw new ApiError(404, ["Split not found"]);
    }

    const name = input.name !== undefined ? input.name.trim() : existing.name;
    if (input.name !== undefined) {
      const duplicate = await db.getFirstAsync<{ id: string }>(
        "SELECT id FROM splits WHERE deleted_at IS NULL AND lower(name) = lower(?) AND id != ?",
        name,
        id,
      );
      if (duplicate) {
        throw new ApiError(409, ["Split name already exists"]);
      }
    }

    const now = nowIso();
    const isActive =
      input.isActive !== undefined ? input.isActive : existing.is_active === 1;
    const days =
      input.days !== undefined ? JSON.stringify(input.days) : existing.days;

    if (input.isActive === true) {
      await db.runAsync(
        "UPDATE splits SET is_active = 0, updated_at = ?, dirty = 1, rejected = 0 WHERE is_active = 1 AND deleted_at IS NULL AND id != ?",
        now,
        id,
      );
    }

    await db.runAsync(
      `UPDATE splits
       SET name = ?, days = ?, is_active = ?, updated_at = ?, dirty = 1, rejected = 0
       WHERE id = ?`,
      name,
      days,
      isActive ? 1 : 0,
      now,
      id,
    );

    const row = await db.getFirstAsync<SplitRow>(
      "SELECT * FROM splits WHERE id = ?",
      id,
    );
    if (!row) {
      throw new Error("Split update failed");
    }
    return row;
  });
  notifyDataChanged();
  return toSplit(updated);
}

export async function deleteSplit(id: string): Promise<void> {
  await withTransaction(async (db) => {
    const existing = await db.getFirstAsync<SplitRow>(
      "SELECT * FROM splits WHERE id = ? AND deleted_at IS NULL",
      id,
    );
    if (!existing) {
      throw new ApiError(404, ["Split not found"]);
    }
    if (existing.synced === 0) {
      await db.runAsync("DELETE FROM splits WHERE id = ?", id);
      return;
    }
    const now = nowIso();
    await db.runAsync(
      "UPDATE splits SET deleted_at = ?, updated_at = ?, dirty = 1, rejected = 0 WHERE id = ?",
      now,
      now,
      id,
    );
  });
  notifyDataChanged();
}
