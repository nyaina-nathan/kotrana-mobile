import type { Exercise, WeightUnit, WorkoutSet } from "@/lib/api";

export type ExerciseMeta = Pick<Exercise, "id" | "name" | "trackingType">;

export type SetValues = {
  value: number;
  weightKg: number | null;
  weightUnit: WeightUnit;
};

export type ExerciseSetGroup = {
  exercise: ExerciseMeta;
  sets: WorkoutSet[];
  caption?: string;
};
