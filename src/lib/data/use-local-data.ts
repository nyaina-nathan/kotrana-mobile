import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

import { useDataVersion } from "@/lib/data/data-version";
import { refreshData } from "@/lib/data/refresh";

type LocalResource<T> = {
  data: T | null;
  loading: boolean;
  error: string | null;
};

/**
 * Runs a local query whenever the stored data version changes, when the
 * screen regains focus, or when `deps` change. The previous result stays
 * visible while the new query runs.
 */
export function useLocalData<T>(
  loader: () => Promise<T>,
  deps: readonly unknown[],
): LocalResource<T> & { reload: () => Promise<void> } {
  const version = useDataVersion();
  const [resource, setResource] = useState<LocalResource<T>>({
    data: null,
    loading: true,
    error: null,
  });

  const mounted = useRef(true);
  const requestId = useRef(0);
  const loaderRef = useRef(loader);

  useEffect(() => {
    loaderRef.current = loader;
  });

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      requestId.current += 1;
    };
  }, []);

  const reload = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const data = await loaderRef.current();
      if (!mounted.current || id !== requestId.current) {
        return;
      }
      setResource({ data, loading: false, error: null });
    } catch {
      if (!mounted.current || id !== requestId.current) {
        return;
      }
      setResource((current) => ({
        data: current.data,
        loading: false,
        error: "Couldn't load your data. Try again.",
      }));
    }
  }, []);

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, ...deps]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { ...resource, reload };
}

/** Shared pull-to-refresh behavior: sync (native) then re-query local data. */
export function useRefresh(reload: () => Promise<void>) {
  const [refreshing, setRefreshing] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshData();
      await reload();
    } finally {
      if (mounted.current) {
        setRefreshing(false);
      }
    }
  }, [reload]);

  return { refreshing, refresh };
}
