import { useCallback, useMemo } from "react";

import { useLocalData, useRefresh } from "@/lib/data/use-local-data";
import { dataStore } from "@/lib/data/store";
import type {
  CreateExerciseInput,
  Exercise,
  UpdateExerciseInput,
} from "@/lib/api";

function sortByName(exercises: Exercise[]): Exercise[] {
  return [...exercises].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
  );
}

export function useExercises() {
  const { data, loading, error, reload } = useLocalData(
    () => dataStore.listExercises(),
    [],
  );
  const { refreshing, refresh } = useRefresh(reload);

  const createExercise = useCallback(
    (input: CreateExerciseInput) => dataStore.createExercise(input),
    [],
  );

  const updateExercise = useCallback(
    (id: string, input: UpdateExerciseInput) =>
      dataStore.updateExercise(id, input),
    [],
  );

  const deleteExercise = useCallback(
    (id: string) => dataStore.deleteExercise(id),
    [],
  );

  const exercises = useMemo(
    () => (data ? sortByName(data) : null),
    [data],
  );

  return {
    exercises,
    loading,
    error,
    refreshing,
    refresh,
    retry: reload,
    createExercise,
    updateExercise,
    deleteExercise,
  };
}
