import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

import { useDataVersion } from "@/lib/data/data-version";
import { refreshData } from "@/lib/data/refresh";
import { dataStore } from "@/lib/data/store";
import type { WorkoutListItem } from "@/lib/api";

const PAGE_SIZE = 20;

type WorkoutsResource = {
  data: WorkoutListItem[] | null;
  total: number;
  loading: boolean;
  error: string | null;
};

export function useWorkouts() {
  const version = useDataVersion();
  const [resource, setResource] = useState<WorkoutsResource>({
    data: null,
    total: 0,
    loading: true,
    error: null,
  });
  const [pagesLoaded, setPagesLoaded] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const mounted = useRef(true);
  const requestId = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(async (pageCount: number) => {
    const id = ++requestId.current;
    try {
      // Re-query all loaded pages in one local read so appending is atomic.
      const result = await dataStore.listWorkouts({
        page: 1,
        limit: PAGE_SIZE * pageCount,
      });
      if (!mounted.current || id !== requestId.current) {
        return;
      }
      setResource({
        data: result.data,
        total: result.total,
        loading: false,
        error: null,
      });
    } catch {
      if (!mounted.current || id !== requestId.current) {
        return;
      }
      setResource((current) => ({
        ...current,
        loading: false,
        error: "Couldn't load your workouts. Try again.",
      }));
    } finally {
      if (mounted.current && id === requestId.current) {
        setLoadingMore(false);
      }
    }
  }, []);

  useEffect(() => {
    // The query is async; the loading flag only flips once it settles.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load(pagesLoaded);
  }, [load, pagesLoaded, version]);

  useFocusEffect(
    useCallback(() => {
      void load(pagesLoaded);
    }, [load, pagesLoaded]),
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshData();
      await load(pagesLoaded);
    } finally {
      if (mounted.current) {
        setRefreshing(false);
      }
    }
  }, [load, pagesLoaded]);

  const retry = useCallback(() => load(pagesLoaded), [load, pagesLoaded]);

  const loadMore = useCallback(() => {
    if (loadingMore) {
      return;
    }
    const current = resource.data;
    if (!current || current.length >= resource.total) {
      return;
    }
    setLoadingMore(true);
    setPagesLoaded((pages) => pages + 1);
  }, [loadingMore, resource.data, resource.total]);

  return {
    workouts: resource.data,
    total: resource.total,
    loading: resource.loading,
    error: resource.error,
    refreshing,
    refresh,
    retry,
    loadMore,
    loadingMore,
    loadMoreError: null as string | null,
    hasMore:
      resource.data !== null && resource.data.length < resource.total,
  };
}
