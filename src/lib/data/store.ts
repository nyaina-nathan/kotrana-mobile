import AsyncStorage from "@react-native-async-storage/async-storage";

import { notifyDataChanged } from "@/lib/data/data-version";
import type { ActiveWorkoutSnapshot, DataStore } from "@/lib/data/types";
import {
  ApiError,
  addWorkoutSet,
  createBodyWeight,
  createExercise,
  createSplit,
  createWorkout,
  deleteExercise,
  deleteSplit,
  deleteWorkout,
  deleteWorkoutSet,
  finishWorkout,
  getActivity,
  getBodyWeights,
  getExercises,
  getSplits,
  getWorkout,
  listWorkouts,
  updateExercise,
  updateSplit,
  updateWorkout,
  updateWorkoutSet,
  type FinishResult,
} from "@/lib/api";

const STORAGE_PREFIX = "kotrana:active-workout:";

let currentUserId: string | null = null;

function storageKey(userId: string): string {
  return `${STORAGE_PREFIX}${userId}`;
}

function parseStoredState(raw: string | null): ActiveWorkoutSnapshot | null {
  if (!raw) {
    return null;
  }
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") {
      return null;
    }
    const record = value as Record<string, unknown>;
    const {
      workoutId,
      performedAt,
      startedAtMs,
      pausedTotalMs,
      pausedAtMs,
      exercises,
    } = record;

    if (
      typeof workoutId !== "string" ||
      workoutId.length === 0 ||
      typeof performedAt !== "string" ||
      typeof startedAtMs !== "number" ||
      !Number.isFinite(startedAtMs) ||
      typeof pausedTotalMs !== "number" ||
      !Number.isFinite(pausedTotalMs) ||
      pausedTotalMs < 0 ||
      (pausedAtMs !== null &&
        (typeof pausedAtMs !== "number" || !Number.isFinite(pausedAtMs))) ||
      !Array.isArray(exercises)
    ) {
      return null;
    }

    const parsedExercises: ActiveWorkoutSnapshot["exercises"] = [];
    const seen = new Set<string>();
    for (const item of exercises) {
      if (!item || typeof item !== "object") {
        return null;
      }
      const entry = item as Record<string, unknown>;
      if (
        typeof entry.id !== "string" ||
        entry.id.length === 0 ||
        typeof entry.name !== "string" ||
        (entry.trackingType !== "reps" &&
          entry.trackingType !== "duration") ||
        seen.has(entry.id)
      ) {
        return null;
      }
      seen.add(entry.id);
      parsedExercises.push({
        id: entry.id,
        name: entry.name,
        trackingType: entry.trackingType,
      });
    }

    return {
      workoutId,
      performedAt,
      startedAtMs,
      pausedTotalMs,
      pausedAtMs: pausedAtMs as number | null,
      exercises: parsedExercises,
    };
  } catch {
    return null;
  }
}

async function notifyAfter<T>(promise: Promise<T>): Promise<T> {
  const result = await promise;
  notifyDataChanged();
  return result;
}

/**
 * Web data store: online-only, backed by the existing HTTP API.
 */
export const dataStore: DataStore = {
  async prepareUser(userId) {
    currentUserId = userId;
  },

  listSplits() {
    return getSplits();
  },
  createSplit(input) {
    return notifyAfter(createSplit(input));
  },
  updateSplit(id, input) {
    return notifyAfter(updateSplit(id, input));
  },
  deleteSplit(id) {
    return notifyAfter(deleteSplit(id));
  },

  listExercises() {
    return getExercises();
  },
  createExercise(input) {
    return notifyAfter(createExercise(input));
  },
  updateExercise(id, input) {
    return notifyAfter(updateExercise(id, input));
  },
  deleteExercise(id) {
    return notifyAfter(deleteExercise(id));
  },

  listWorkouts(params) {
    return listWorkouts(params);
  },
  async getWorkout(id) {
    try {
      return await getWorkout(id);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        return null;
      }
      throw error;
    }
  },
  createWorkout(input) {
    return notifyAfter(createWorkout(input));
  },
  updateWorkout(id, input) {
    return notifyAfter(updateWorkout(id, input));
  },
  deleteWorkout(id) {
    return notifyAfter(deleteWorkout(id));
  },
  addWorkoutSet(workoutId, input) {
    return notifyAfter(addWorkoutSet(workoutId, input));
  },
  updateWorkoutSet(id, input) {
    return notifyAfter(updateWorkoutSet(id, input));
  },
  deleteWorkoutSet(id) {
    return notifyAfter(deleteWorkoutSet(id));
  },
  finishWorkout(workoutId, input) {
    return notifyAfter(finishWorkout(workoutId, input));
  },
  async computeFinishResult(workoutId): Promise<FinishResult | null> {
    try {
      return await finishWorkout(workoutId);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        return null;
      }
      throw error;
    }
  },

  getActivity(from, to) {
    return getActivity(from, to);
  },

  listBodyWeights() {
    return getBodyWeights();
  },
  createBodyWeight(input) {
    return notifyAfter(createBodyWeight(input));
  },

  async loadActiveWorkout() {
    const userId = currentUserId;
    if (!userId) {
      return null;
    }
    const key = storageKey(userId);
    let storedRaw: string | null = null;
    try {
      storedRaw = await AsyncStorage.getItem(key);
    } catch {
      storedRaw = null;
    }

    const parsed = parseStoredState(storedRaw);
    if (!parsed) {
      if (storedRaw !== null) {
        void AsyncStorage.removeItem(key).catch(() => undefined);
      }
      return null;
    }

    try {
      const detail = await getWorkout(parsed.workoutId);
      if (detail.finishedAt !== null) {
        void AsyncStorage.removeItem(key).catch(() => undefined);
        return null;
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        void AsyncStorage.removeItem(key).catch(() => undefined);
        return null;
      }
    }
    return parsed;
  },
  async saveActiveWorkout(state) {
    const userId = currentUserId;
    if (!userId) {
      return;
    }
    const key = storageKey(userId);
    if (state === null) {
      await AsyncStorage.removeItem(key).catch(() => undefined);
    } else {
      await AsyncStorage.setItem(key, JSON.stringify(state)).catch(
        () => undefined,
      );
    }
  },
};
