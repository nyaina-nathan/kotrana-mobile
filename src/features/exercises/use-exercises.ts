import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  ApiError,
  NetworkError,
  createExercise as createExerciseRequest,
  deleteExercise as deleteExerciseRequest,
  getExercises,
  updateExercise as updateExerciseRequest,
  type CreateExerciseInput,
  type Exercise,
  type UpdateExerciseInput,
} from "@/lib/api";

type ExerciseResource = {
  data: Exercise[] | null;
  loading: boolean;
  error: string | null;
};

function describeLoadError(error: unknown): string {
  if (error instanceof NetworkError) {
    return "Can't reach the server. Check your connection and try again.";
  }
  if (error instanceof ApiError && error.status >= 500) {
    return "The server isn't responding right now. Try again in a moment.";
  }
  return "Couldn't load your exercises. Try again.";
}

function sortByName(exercises: Exercise[]): Exercise[] {
  return [...exercises].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
  );
}

export function useExercises() {
  const [resource, setResource] = useState<ExerciseResource>({
    data: null,
    loading: true,
    error: null,
  });
  const [refreshing, setRefreshing] = useState(false);

  const mounted = useRef(true);
  const requestId = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(async (showLoading: boolean, showRefresh = false) => {
    const id = ++requestId.current;

    if (showLoading) {
      setResource((current) => ({ ...current, loading: true, error: null }));
    }
    if (showRefresh) {
      setRefreshing(true);
    }

    try {
      const data = await getExercises();
      if (!mounted.current || id !== requestId.current) {
        return;
      }
      setResource({ data, loading: false, error: null });
    } catch (error) {
      if (!mounted.current || id !== requestId.current) {
        return;
      }
      setResource((current) => ({
        data: current.data,
        loading: false,
        error: describeLoadError(error),
      }));
    } finally {
      if (mounted.current && id === requestId.current) {
        setRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load(false);
    }, [load]),
  );

  const refresh = useCallback(() => load(false, true), [load]);
  const retry = useCallback(() => load(true), [load]);

  const invalidateLoads = useCallback(() => {
    requestId.current += 1;
    setRefreshing(false);
  }, []);

  const createExercise = useCallback(
    async (input: CreateExerciseInput) => {
      invalidateLoads();
      const created = await createExerciseRequest(input);

      if (mounted.current) {
        setResource((current) => ({
          data: sortByName(
            current.data ? [...current.data, created] : [created],
          ),
          loading: false,
          error: null,
        }));
      }
      return created;
    },
    [invalidateLoads],
  );

  const updateExercise = useCallback(
    async (id: string, input: UpdateExerciseInput) => {
      invalidateLoads();
      const updated = await updateExerciseRequest(id, input);

      if (mounted.current) {
        setResource((current) => ({
          data: sortByName(
            current.data
              ? current.data.map((exercise) =>
                  exercise.id === updated.id ? updated : exercise,
                )
              : [updated],
          ),
          loading: false,
          error: null,
        }));
      }
      return updated;
    },
    [invalidateLoads],
  );

  const deleteExercise = useCallback(
    async (id: string) => {
      invalidateLoads();
      await deleteExerciseRequest(id);

      if (mounted.current) {
        setResource((current) => ({
          data: current.data
            ? current.data.filter((exercise) => exercise.id !== id)
            : current.data,
          loading: false,
          error: null,
        }));
      }
    },
    [invalidateLoads],
  );

  return {
    exercises: resource.data,
    loading: resource.loading,
    error: resource.error,
    refreshing,
    refresh,
    retry,
    createExercise,
    updateExercise,
    deleteExercise,
  };
}
