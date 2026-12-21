import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  ApiError,
  NetworkError,
  createSplit as createSplitRequest,
  deleteSplit as deleteSplitRequest,
  getSplits,
  updateSplit as updateSplitRequest,
  type CreateSplitInput,
  type Split,
  type UpdateSplitInput,
} from "@/lib/api";

type SplitsResource = {
  data: Split[] | null;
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
  return "Couldn't load your splits. Try again.";
}

function timestamp(iso: string): number {
  const value = new Date(iso).getTime();
  return Number.isNaN(value) ? 0 : value;
}

function sortSplits(splits: Split[]): Split[] {
  return [...splits].sort((a, b) => {
    if (a.isActive !== b.isActive) {
      return a.isActive ? -1 : 1;
    }
    const updated = timestamp(b.updatedAt) - timestamp(a.updatedAt);
    if (updated !== 0) {
      return updated;
    }
    const created = timestamp(b.createdAt) - timestamp(a.createdAt);
    if (created !== 0) {
      return created;
    }
    return a.id.localeCompare(b.id);
  });
}

export function useSplits() {
  const [resource, setResource] = useState<SplitsResource>({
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
      const data = await getSplits();
      if (!mounted.current || id !== requestId.current) {
        return;
      }
      setResource({ data: sortSplits(data), loading: false, error: null });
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

  const createSplit = useCallback(
    async (input: CreateSplitInput) => {
      invalidateLoads();
      const created = await createSplitRequest(input);

      if (mounted.current) {
        setResource((current) => {
          const existing = current.data ?? [];
          const adjusted = created.isActive
            ? existing.map((split) =>
                split.isActive ? { ...split, isActive: false } : split,
              )
            : existing;

          return {
            data: sortSplits([...adjusted, created]),
            loading: false,
            error: null,
          };
        });
      }
      return created;
    },
    [invalidateLoads],
  );

  const updateSplit = useCallback(
    async (id: string, input: UpdateSplitInput) => {
      invalidateLoads();
      const updated = await updateSplitRequest(id, input);

      if (mounted.current) {
        setResource((current) => {
          const existing = current.data ?? [];
          const adjusted = existing.map((split) => {
            if (split.id === updated.id) {
              return updated;
            }
            if (updated.isActive && split.isActive) {
              return { ...split, isActive: false };
            }
            return split;
          });

          const found = existing.some((split) => split.id === updated.id);
          return {
            data: sortSplits(found ? adjusted : [updated]),
            loading: false,
            error: null,
          };
        });
      }
      return updated;
    },
    [invalidateLoads],
  );

  const deleteSplit = useCallback(
    async (id: string) => {
      invalidateLoads();
      await deleteSplitRequest(id);

      if (mounted.current) {
        setResource((current) => ({
          data: current.data
            ? current.data.filter((split) => split.id !== id)
            : current.data,
          loading: false,
          error: null,
        }));
      }
    },
    [invalidateLoads],
  );

  return {
    splits: resource.data,
    loading: resource.loading,
    error: resource.error,
    refreshing,
    refresh,
    retry,
    createSplit,
    updateSplit,
    deleteSplit,
  };
}
