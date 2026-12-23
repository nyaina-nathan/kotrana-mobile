import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

import type { ExerciseMeta } from "@/features/workouts/types";
import { describeWorkoutDetailError } from "@/features/workouts/validation";
import {
  ApiError,
  addWorkoutSet,
  deleteWorkoutSet,
  getExercises,
  getWorkout,
  updateWorkoutSet,
  type Exercise,
  type WorkoutDetail,
  type WorkoutSet,
} from "@/lib/api";

type DetailResource = {
  workout: WorkoutDetail | null;
  exercises: Exercise[] | null;
  loading: boolean;
  error: string | null;
  notFound: boolean;
};

function sortByPosition(sets: WorkoutSet[]): WorkoutSet[] {
  return [...sets].sort((a, b) => a.position - b.position);
}

export function useWorkoutDetail(workoutId: string) {
  const [resource, setResource] = useState<DetailResource>({
    workout: null,
    exercises: null,
    loading: true,
    error: null,
    notFound: false,
  });

  const mounted = useRef(true);
  const requestId = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(
    async (showLoading: boolean) => {
      if (!workoutId) {
        setResource({
          workout: null,
          exercises: null,
          loading: false,
          error: "Workout not found",
          notFound: true,
        });
        return;
      }

      const id = ++requestId.current;
      if (showLoading) {
        setResource((current) => ({
          ...current,
          loading: true,
          error: null,
          notFound: false,
        }));
      }

      try {
        const [workout, exercises] = await Promise.all([
          getWorkout(workoutId),
          getExercises(),
        ]);
        if (!mounted.current || id !== requestId.current) {
          return;
        }
        const sortedExercises = [...exercises].sort((a, b) =>
          a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
        );
        setResource({
          workout: { ...workout, sets: sortByPosition(workout.sets) },
          exercises: sortedExercises,
          loading: false,
          error: null,
          notFound: false,
        });
      } catch (error) {
        if (!mounted.current || id !== requestId.current) {
          return;
        }
        if (error instanceof ApiError && error.status === 404) {
          setResource({
            workout: null,
            exercises: null,
            loading: false,
            error: "Workout not found",
            notFound: true,
          });
          return;
        }
        setResource((current) => ({
          ...current,
          loading: false,
          error: describeWorkoutDetailError(error),
          notFound: false,
        }));
      }
    },
    [workoutId],
  );

  useFocusEffect(
    useCallback(() => {
      void load(false);
    }, [load]),
  );

  const retry = useCallback(() => load(true), [load]);

  const addSet = useCallback(
    async (exercise: ExerciseMeta, value: number) => {
      const created = await addWorkoutSet(
        workoutId,
        exercise.trackingType === "duration"
          ? { exerciseId: exercise.id, durationSeconds: value }
          : { exerciseId: exercise.id, reps: value },
      );
      if (!mounted.current) {
        return created;
      }
      setResource((current) => {
        if (!current.workout) {
          return current;
        }
        const existing = current.workout.sets.filter(
          (set) => set.id !== created.id,
        );
        return {
          ...current,
          workout: {
            ...current.workout,
            sets: sortByPosition([...existing, created]),
          },
        };
      });
      return created;
    },
    [workoutId],
  );

  const updateSet = useCallback(
    async (exercise: ExerciseMeta, set: WorkoutSet, value: number) => {
      const updated = await updateWorkoutSet(
        set.id,
        exercise.trackingType === "duration"
          ? { durationSeconds: value }
          : { reps: value },
      );
      if (!mounted.current) {
        return updated;
      }
      setResource((current) => {
        if (!current.workout) {
          return current;
        }
        return {
          ...current,
          workout: {
            ...current.workout,
            sets: sortByPosition(
              current.workout.sets.map((item) =>
                item.id === updated.id ? updated : item,
              ),
            ),
          },
        };
      });
      return updated;
    },
    [],
  );

  const deleteSet = useCallback(async (setId: string) => {
    await deleteWorkoutSet(setId);
    if (!mounted.current) {
      return;
    }
    setResource((current) => {
      if (!current.workout) {
        return current;
      }
      return {
        ...current,
        workout: {
          ...current.workout,
          sets: current.workout.sets.filter((set) => set.id !== setId),
        },
      };
    });
  }, []);

  return {
    workout: resource.workout,
    exercises: resource.exercises,
    loading: resource.loading,
    error: resource.error,
    notFound: resource.notFound,
    retry,
    addSet,
    updateSet,
    deleteSet,
  };
}
