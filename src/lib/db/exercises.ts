import type { Exercise, TrackingType } from "@/lib/api";
import { withDatabase } from "@/lib/db/database";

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
    libraryExerciseId: "",
    name: row.name,
    trackingType: row.tracking_type,
    imageUrl: null,
    primaryMuscles: [],
    equipment: null,
    level: null,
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
