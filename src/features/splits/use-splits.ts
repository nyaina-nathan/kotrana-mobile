import { useCallback, useMemo } from "react";

import { useLocalData, useRefresh } from "@/lib/data/use-local-data";
import { dataStore } from "@/lib/data/store";
import type {
  CreateSplitInput,
  Split,
  UpdateSplitInput,
} from "@/lib/api";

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
  const { data, loading, error, reload } = useLocalData(
    () => dataStore.listSplits(),
    [],
  );
  const { refreshing, refresh } = useRefresh(reload);

  const createSplit = useCallback(
    (input: CreateSplitInput) => dataStore.createSplit(input),
    [],
  );

  const updateSplit = useCallback(
    (id: string, input: UpdateSplitInput) => dataStore.updateSplit(id, input),
    [],
  );

  const deleteSplit = useCallback(
    (id: string) => dataStore.deleteSplit(id),
    [],
  );

  const splits = useMemo(() => (data ? sortSplits(data) : null), [data]);

  return {
    splits,
    loading,
    error,
    refreshing,
    refresh,
    retry: reload,
    createSplit,
    updateSplit,
    deleteSplit,
  };
}
