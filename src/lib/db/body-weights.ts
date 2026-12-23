import { notifyDataChanged } from "@/lib/data/data-version";
import { withDatabase, withTransaction } from "@/lib/db/database";
import { newId, nowIso } from "@/lib/db/util";
import type { BodyWeightEntry, CreateBodyWeightInput } from "@/lib/api";

export type BodyWeightRow = {
  id: string;
  weight_kg: number;
  measured_on: string;
  created_at: string;
  dirty: number;
  synced: number;
  rejected: number;
};

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function localToday(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

function toBodyWeight(row: BodyWeightRow): BodyWeightEntry {
  return {
    id: row.id,
    weightKg: row.weight_kg,
    measuredOn: row.measured_on,
    createdAt: row.created_at,
  };
}

export async function listBodyWeights(): Promise<BodyWeightEntry[]> {
  const rows = await withDatabase((db) =>
    db.getAllAsync<BodyWeightRow>(
      `SELECT * FROM body_weights
       ORDER BY measured_on DESC, created_at DESC, id DESC`,
    ),
  );
  return rows.map(toBodyWeight);
}

export async function createBodyWeight(
  input: CreateBodyWeightInput,
): Promise<BodyWeightEntry> {
  const created = await withTransaction(async (db) => {
    const id = newId();
    await db.runAsync(
      `INSERT INTO body_weights
        (id, weight_kg, measured_on, created_at, dirty, synced, rejected)
       VALUES (?, ?, ?, ?, 1, 0, 0)`,
      id,
      Math.round(input.weightKg * 1000) / 1000,
      input.measuredOn ?? localToday(),
      nowIso(),
    );
    const row = await db.getFirstAsync<BodyWeightRow>(
      "SELECT * FROM body_weights WHERE id = ?",
      id,
    );
    if (!row) {
      throw new Error("Body weight insert failed");
    }
    return row;
  });
  notifyDataChanged();
  return toBodyWeight(created);
}
