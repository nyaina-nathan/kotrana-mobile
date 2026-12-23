import { useCallback, useMemo } from "react";

import type { ExerciseMeta } from "@/features/workouts/types";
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
    async (exercise: ExerciseMeta, value: number) => {
      const created = await dataStore.addWorkoutSet(
        workoutId,
        exercise.trackingType === "duration"
          ? { exerciseId: exercise.id, durationSeconds: value }
          : { exerciseId: exercise.id, reps: value },
      );
      return created;
    },
    [workoutId],
  );

  const updateSet = useCallback(
    async (exercise: ExerciseMeta, set: WorkoutSet, value: number) => {
      const updated = await dataStore.updateWorkoutSet(
        set.id,
        exercise.trackingType === "duration"
          ? { durationSeconds: value }
          : { reps: value },
      );
      return updated;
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
    deleteSet,
  };
}
