import { useCallback, useEffect, useRef, useState } from "react";

import {
  listLibraryExercises,
  type LibraryExercisesQuery,
  type PaginatedLibraryExercises,
} from "@/lib/library-api";

type LibraryListState = {
  result: PaginatedLibraryExercises | null;
  loading: boolean;
  error: string | null;
};

export function useLibraryExercises(query: LibraryExercisesQuery) {
  const equipmentKey = (query.equipment ?? []).join(",");
  const [state, setState] = useState<LibraryListState>({
    result: null,
    loading: true,
    error: null,
  });
  const requestId = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      requestId.current += 1;
    };
  }, []);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setState((current) => ({
      result: current.result,
      loading: true,
      error: null,
    }));
    try {
      const result = await listLibraryExercises({
        search: query.search,
        muscle: query.muscle,
        equipment: equipmentKey ? equipmentKey.split(",") : undefined,
        page: query.page,
      });
      if (!mounted.current || id !== requestId.current) {
        return;
      }
      setState({ result, loading: false, error: null });
    } catch (error) {
      if (!mounted.current || id !== requestId.current) {
        return;
      }
      setState((current) => ({
        result: current.result,
        loading: false,
        error:
          error instanceof Error && error.message
            ? error.message
            : "Couldn't load the exercise library. Try again.",
      }));
    }
  }, [query.search, query.muscle, equipmentKey, query.page]);

  useEffect(() => {
    void load();
  }, [load]);

  return { ...state, retry: load };
}
