import { useCallback, useMemo } from "react";

import type {
  ExerciseMeta,
  SetValues,
  WeightValues,
} from "@/features/workouts/types";
import { useLocalData } from "@/lib/data/use-local-data";
import { dataStore } from "@/lib/data/store";
import type { Exercise, WorkoutSet } from "@/lib/api";

function sortByPosition(sets: WorkoutSet[]): WorkoutSet[] {
  return [...sets].sort((a, b) => a.position - b.position);
}

function sortExercises(exercises: Exercise[]): Exercise[] {
  return [...exercises].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
  );
}

export function useWorkoutDetail(workoutId: string) {
  const { data, loading, error: loadError, reload } = useLocalData(async () => {
    if (!workoutId) {
      return { workout: null, exercises: null };
    }
    const [workout, exercises] = await Promise.all([
      dataStore.getWorkout(workoutId),
      dataStore.listExercises(),
    ]);
    return { workout, exercises };
  }, [workoutId]);

  const workout = useMemo(
    () =>
      data?.workout
        ? { ...data.workout, sets: sortByPosition(data.workout.sets) }
        : null,
    [data],
  );
  const exercises = useMemo(
    () => (data?.exercises ? sortExercises(data.exercises) : null),
    [data],
  );

  const notFound =
    !loading && loadError === null && data !== null && workout === null;
  const error = loadError ?? (notFound ? "Workout not found" : null);

  const addSet = useCallback(
    async (exercise: ExerciseMeta, values: SetValues) => {
      const created = await dataStore.addWorkoutSet(workoutId, {
        exerciseId: exercise.id,
        ...(exercise.trackingType === "duration"
          ? { durationSeconds: values.value }
          : { reps: values.value }),
        ...(values.weightKg !== null
          ? { weightKg: values.weightKg, weightUnit: values.weightUnit }
          : {}),
      });
      return created;
    },
    [workoutId],
  );

  const updateSet = useCallback(
    async (exercise: ExerciseMeta, set: WorkoutSet, values: SetValues) => {
      const updated = await dataStore.updateWorkoutSet(set.id, {
        ...(exercise.trackingType === "duration"
          ? { durationSeconds: values.value }
          : { reps: values.value }),
        weightKg: values.weightKg,
        weightUnit: values.weightUnit,
      });
      return updated;
    },
    [],
  );

  const applyWeightToSets = useCallback(
    async (_exercise: ExerciseMeta, sets: WorkoutSet[], weight: WeightValues) => {
      for (const set of sets) {
        await dataStore.updateWorkoutSet(set.id, {
          weightKg: weight.weightKg,
          weightUnit: weight.weightUnit,
        });
      }
    },
    [],
  );

  const deleteSet = useCallback(async (setId: string) => {
    await dataStore.deleteWorkoutSet(setId);
  }, []);

  return {
    workout,
    exercises,
    loading,
    error,
    notFound,
    retry: reload,
    addSet,
    updateSet,
    applyWeightToSets,
    deleteSet,
  };
}
