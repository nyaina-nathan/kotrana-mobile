import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { describeWorkoutsLoadError } from "@/features/workouts/validation";
import { listWorkouts, type WorkoutListItem } from "@/lib/api";

const PAGE_SIZE = 20;

type WorkoutsResource = {
  data: WorkoutListItem[] | null;
  page: number;
  total: number;
  loading: boolean;
  error: string | null;
};

export function useWorkouts() {
  const [resource, setResource] = useState<WorkoutsResource>({
    data: null,
    page: 1,
    total: 0,
    loading: true,
    error: null,
  });
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);

  const mounted = useRef(true);
  const requestId = useRef(0);
  const moreRequestId = useRef(0);
  const loadingMoreRef = useRef(false);
  const pageRef = useRef(1);
  const totalRef = useRef(0);
  const dataLengthRef = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const loadFirst = useCallback(async (showLoading: boolean, showRefresh = false) => {
    const id = ++requestId.current;
    moreRequestId.current += 1;
    loadingMoreRef.current = false;
    setLoadingMore(false);
    setLoadMoreError(null);

    if (showLoading) {
      setResource((current) => ({ ...current, loading: true, error: null }));
    }
    if (showRefresh) {
      setRefreshing(true);
    }

    try {
      const result = await listWorkouts({ page: 1, limit: PAGE_SIZE });
      if (!mounted.current || id !== requestId.current) {
        return;
      }
      pageRef.current = result.page;
      totalRef.current = result.total;
      dataLengthRef.current = result.data.length;
      setResource({
        data: result.data,
        page: result.page,
        total: result.total,
        loading: false,
        error: null,
      });
    } catch (error) {
      if (!mounted.current || id !== requestId.current) {
        return;
      }
      setResource((current) => ({
        ...current,
        loading: false,
        error: describeWorkoutsLoadError(error),
      }));
    } finally {
      if (mounted.current && id === requestId.current) {
        setRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadFirst(false);
    }, [loadFirst]),
  );

  const refresh = useCallback(
    () => loadFirst(false, true),
    [loadFirst],
  );
  const retry = useCallback(() => loadFirst(true), [loadFirst]);

  const loadMore = useCallback(async () => {
    if (
      loadingMoreRef.current ||
      dataLengthRef.current >= totalRef.current
    ) {
      return;
    }
    const requestAtStart = requestId.current;
    const moreId = ++moreRequestId.current;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    setLoadMoreError(null);

    try {
      const nextPage = pageRef.current + 1;
      const result = await listWorkouts({ page: nextPage, limit: PAGE_SIZE });
      if (
        !mounted.current ||
        requestAtStart !== requestId.current ||
        moreId !== moreRequestId.current
      ) {
        return;
      }
      pageRef.current = result.page;
      totalRef.current = result.total;
      setResource((current) => {
        const existing = current.data ?? [];
        const seen = new Set(existing.map((item) => item.id));
        const appended = result.data.filter((item) => !seen.has(item.id));
        const data = [...existing, ...appended];
        dataLengthRef.current = data.length;
        return {
          ...current,
          data,
          page: result.page,
          total: result.total,
          error: null,
        };
      });
    } catch (error) {
      if (
        !mounted.current ||
        requestAtStart !== requestId.current ||
        moreId !== moreRequestId.current
      ) {
        return;
      }
      setLoadMoreError(describeWorkoutsLoadError(error));
    } finally {
      if (mounted.current && moreId === moreRequestId.current) {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }
    }
  }, []);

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
    loadMoreError,
    hasMore:
      resource.data !== null && resource.data.length < resource.total,
  };
}
