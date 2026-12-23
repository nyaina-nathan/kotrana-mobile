import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  toWorkoutQueryRange,
  type WorkoutDateRange,
} from "@/features/workouts/workout-date-range";
import { useDataVersion } from "@/lib/data/data-version";
import { refreshData } from "@/lib/data/refresh";
import { dataStore } from "@/lib/data/store";
import type { WorkoutListItem } from "@/lib/api";

const PAGE_SIZE = 20;

type WorkoutsResource = {
  key: string;
  data: WorkoutListItem[] | null;
  total: number;
  loading: boolean;
  error: string | null;
};

export function useWorkouts(dateRange: WorkoutDateRange | null = null) {
  const version = useDataVersion();
  const fromDate = dateRange?.from ?? null;
  const toDate = dateRange?.to ?? null;
  const filterKey = `${fromDate ?? ""}|${toDate ?? ""}`;
  const query = useMemo(
    () => toWorkoutQueryRange(fromDate, toDate),
    [fromDate, toDate],
  );

  const [resource, setResource] = useState<WorkoutsResource>(() => ({
    key: filterKey,
    data: null,
    total: 0,
    loading: true,
    error: null,
  }));
  const [pagination, setPagination] = useState(() => ({
    key: filterKey,
    pages: 1,
  }));
  const pagesLoaded = pagination.key === filterKey ? pagination.pages : 1;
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

  useEffect(() => {
    // Reset pagination for a new filter so the next render loads page one.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPagination((current) =>
      current.key === filterKey ? current : { key: filterKey, pages: 1 },
    );
  }, [filterKey]);

  const load = useCallback(
    async (pageCount: number) => {
      const id = ++requestId.current;
      try {
        // Re-query all loaded pages in one local read so appending is atomic.
        const result = await dataStore.listWorkouts({
          ...query,
          page: 1,
          limit: PAGE_SIZE * pageCount,
        });
        if (!mounted.current || id !== requestId.current) {
          return;
        }
        setResource({
          key: filterKey,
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
          key: filterKey,
          loading: false,
          error: "Couldn't load your workouts. Try again.",
        }));
      } finally {
        if (mounted.current && id === requestId.current) {
          setLoadingMore(false);
        }
      }
    },
    [filterKey, query],
  );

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
    if (resource.key !== filterKey) {
      return;
    }
    const current = resource.data;
    if (!current || current.length >= resource.total) {
      return;
    }
    setLoadingMore(true);
    setPagination({ key: filterKey, pages: pagesLoaded + 1 });
  }, [filterKey, loadingMore, pagesLoaded, resource]);

  const matched = resource.key === filterKey;
  const data = matched ? resource.data : null;
  const total = matched ? resource.total : 0;

  return {
    workouts: data,
    total,
    loading: !matched || resource.loading,
    error: matched ? resource.error : null,
    refreshing,
    refresh,
    retry,
    loadMore,
    loadingMore,
    loadMoreError: null as string | null,
    hasMore: data !== null && data.length < total,
  };
}
