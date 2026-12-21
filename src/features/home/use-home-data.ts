import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  getThreeMonthRange,
  type ActivityRange,
} from "@/features/home/date";
import {
  ApiError,
  NetworkError,
  getActivity,
  getSplits,
  type ActivityDay,
  type Split,
} from "@/lib/api";

export type HomeResource<T> = {
  data: T | null;
  loading: boolean;
  error: string | null;
};

function describeError(error: unknown, fallback: string): string {
  if (error instanceof NetworkError) {
    return "Can't reach the server. Check your connection and try again.";
  }
  if (error instanceof ApiError && error.status >= 500) {
    return "The server isn't responding right now. Try again in a moment.";
  }
  return fallback;
}

export function useHomeData() {
  const [splits, setSplits] = useState<HomeResource<Split[]>>({
    data: null,
    loading: true,
    error: null,
  });
  const [activity, setActivity] = useState<HomeResource<ActivityDay[]>>({
    data: null,
    loading: true,
    error: null,
  });
  const [range, setRange] = useState<ActivityRange>(() =>
    getThreeMonthRange(),
  );
  const [refreshing, setRefreshing] = useState(false);

  const mounted = useRef(true);
  const splitsRequest = useRef(0);
  const activityRequest = useRef(0);
  const allRequest = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const loadSplits = useCallback(async (showLoading: boolean) => {
    const requestId = ++splitsRequest.current;

    if (showLoading) {
      setSplits((current) => ({ ...current, loading: true, error: null }));
    }

    try {
      const data = await getSplits();
      if (!mounted.current || requestId !== splitsRequest.current) {
        return;
      }
      setSplits({ data, loading: false, error: null });
    } catch (error) {
      if (!mounted.current || requestId !== splitsRequest.current) {
        return;
      }
      setSplits((current) => ({
        data: current.data,
        loading: false,
        error: describeError(error, "Couldn't load today's split."),
      }));
    }
  }, []);

  const loadActivity = useCallback(async (showLoading: boolean) => {
    const requestId = ++activityRequest.current;
    const nextRange = getThreeMonthRange();

    if (showLoading) {
      setActivity((current) => ({ ...current, loading: true, error: null }));
    }

    try {
      const data = await getActivity(nextRange.from, nextRange.to);
      if (!mounted.current || requestId !== activityRequest.current) {
        return;
      }
      setRange(nextRange);
      setActivity({ data, loading: false, error: null });
    } catch (error) {
      if (!mounted.current || requestId !== activityRequest.current) {
        return;
      }
      setRange(nextRange);
      setActivity((current) => ({
        data: current.data,
        loading: false,
        error: describeError(error, "Couldn't load recent activity."),
      }));
    }
  }, []);

  const loadAll = useCallback(
    async (showRefresh: boolean) => {
      const requestId = ++allRequest.current;

      if (showRefresh) {
        setRefreshing(true);
      }

      try {
        await loadSplits(false);
        await loadActivity(false);
      } finally {
        if (mounted.current && requestId === allRequest.current) {
          setRefreshing(false);
        }
      }
    },
    [loadActivity, loadSplits],
  );

  useFocusEffect(
    useCallback(() => {
      void loadAll(false);
    }, [loadAll]),
  );

  const refresh = useCallback(() => loadAll(true), [loadAll]);

  const retrySplits = useCallback(() => {
    void loadSplits(true);
  }, [loadSplits]);

  const retryActivity = useCallback(() => {
    void loadActivity(true);
  }, [loadActivity]);

  return {
    splits,
    activity,
    range,
    refreshing,
    refresh,
    retrySplits,
    retryActivity,
  };
}
