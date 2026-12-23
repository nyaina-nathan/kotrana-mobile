import { useCallback, useState } from "react";

import {
  getThreeMonthRange,
  type ActivityRange,
} from "@/features/home/date";
import { useLocalData, useRefresh } from "@/lib/data/use-local-data";
import { dataStore } from "@/lib/data/store";
import type { ActivityDay, BodyWeightEntry, Split } from "@/lib/api";

export type HomeResource<T> = {
  data: T | null;
  loading: boolean;
  error: string | null;
};

export function useHomeData() {
  const [fallbackRange] = useState<ActivityRange>(() => getThreeMonthRange());

  const splitsResource = useLocalData(() => dataStore.listSplits(), []);
  const activityResource = useLocalData(async () => {
    const nextRange = getThreeMonthRange();
    const days = await dataStore.getActivity(nextRange.from, nextRange.to);
    return { days, range: nextRange };
  }, []);
  const bodyWeightsResource = useLocalData(
    () => dataStore.listBodyWeights(),
    [],
  );

  const { reload: reloadSplits } = splitsResource;
  const { reload: reloadActivity } = activityResource;
  const { reload: reloadBodyWeights } = bodyWeightsResource;
  const reloadAll = useCallback(async () => {
    await Promise.all([
      reloadSplits(),
      reloadActivity(),
      reloadBodyWeights(),
    ]);
  }, [reloadActivity, reloadBodyWeights, reloadSplits]);

  const { refreshing, refresh } = useRefresh(reloadAll);

  const splits: HomeResource<Split[]> = {
    data: splitsResource.data,
    loading: splitsResource.loading,
    error: splitsResource.error,
  };
  const activity: HomeResource<ActivityDay[]> = {
    data: activityResource.data?.days ?? null,
    loading: activityResource.loading,
    error: activityResource.error,
  };
  const bodyWeights: HomeResource<BodyWeightEntry[]> = {
    data: bodyWeightsResource.data,
    loading: bodyWeightsResource.loading,
    error: bodyWeightsResource.error,
  };

  return {
    splits,
    activity,
    bodyWeights,
    range: activityResource.data?.range ?? fallbackRange,
    refreshing,
    refresh,
    retrySplits: splitsResource.reload,
    retryActivity: activityResource.reload,
    retryBodyWeights: bodyWeightsResource.reload,
  };
}
