import { useCallback, useState } from "react";

import {
  createExercise,
  deleteExercise,
  getExercises,
  type Exercise,
  type TrackingType,
  updateExercise,
} from "@/lib/api";
import { notifyDataChanged } from "@/lib/data/data-version";
import { refreshData } from "@/lib/data/refresh";
import { useLocalData } from "@/lib/data/use-local-data";

export function useUserExercises() {
  const { data, loading, error, reload } = useLocalData(
    () => getExercises(),
    [],
  );
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const run = useCallback(
    async <T,>(key: string, action: () => Promise<T>): Promise<T> => {
      setPendingKey(key);
      setActionError(null);
      try {
        const result = await action();
        try {
          await refreshData();
        } catch {
          // The server change succeeded; native sync will retry in the background.
        }
        notifyDataChanged();
        await reload();
        return result;
      } catch (caught) {
        const message =
          caught instanceof Error && caught.message
            ? caught.message
            : "Couldn't update your exercises. Try again.";
        setActionError(message);
        throw caught;
      } finally {
        setPendingKey(null);
      }
    },
    [reload],
  );

  const addExercise = useCallback(
    (libraryExerciseId: string) =>
      run(`add:${libraryExerciseId}`, () =>
        createExercise({ libraryExerciseId }),
      ),
    [run],
  );

  const removeExercise = useCallback(
    (exercise: Exercise) => run(`remove:${exercise.id}`, () => deleteExercise(exercise.id)),
    [run],
  );

  const setTrackingType = useCallback(
    (exercise: Exercise, trackingType: TrackingType) =>
      run(`tracking:${exercise.id}`, () =>
        updateExercise(exercise.id, { trackingType }),
      ),
    [run],
  );

  return {
    exercises: data,
    loading,
    error,
    actionError,
    clearActionError: () => setActionError(null),
    pendingKey,
    retry: reload,
    addExercise,
    removeExercise,
    setTrackingType,
  };
}
