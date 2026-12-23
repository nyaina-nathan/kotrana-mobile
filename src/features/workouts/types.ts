import type { Exercise, WorkoutSet } from "@/lib/api";

export type ExerciseMeta = Pick<Exercise, "id" | "name" | "trackingType">;

export type ExerciseSetGroup = {
  exercise: ExerciseMeta;
  sets: WorkoutSet[];
  caption?: string;
};
