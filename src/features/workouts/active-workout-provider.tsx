import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AppState } from "react-native";

import { useAuth } from "@/features/auth/auth-provider";
import { computeDurationMinutes } from "@/features/workouts/format";
import { useDataVersion } from "@/lib/data/data-version";
import { dataStore } from "@/lib/data/store";
import type { ActiveWorkoutSnapshot } from "@/lib/data/types";
import type {
  Exercise,
  FinishResult,
  TrackingType,
} from "@/lib/api";

export type ActiveExercise = {
  id: string;
  name: string;
  trackingType: TrackingType;
};

export type ActiveWorkoutState = ActiveWorkoutSnapshot;

export type FinishRecord = {
  workoutId: string;
  result: FinishResult;
};

type ActiveWorkoutContextValue = {
  activeWorkout: ActiveWorkoutState | null;
  elapsedMs: number;
  isPaused: boolean;
  hydrating: boolean;
  lastFinish: FinishRecord | null;
  startWorkout: (exercises: Exercise[]) => Promise<ActiveWorkoutState>;
  addExercises: (exercises: Exercise[]) => void;
  removeExercise: (exerciseId: string) => void;
  pause: () => void;
  resume: () => void;
  finishActiveWorkout: () => Promise<FinishRecord>;
  discardActiveWorkout: () => Promise<void>;
  recordFinishResult: (result: FinishResult | null) => void;
};

const ActiveWorkoutContext = createContext<ActiveWorkoutContextValue | null>(
  null,
);

function toActiveExercise(exercise: Exercise): ActiveExercise {
  return {
    id: exercise.id,
    name: exercise.name,
    trackingType: exercise.trackingType,
  };
}

export function ActiveWorkoutProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [state, setState] = useState<ActiveWorkoutState | null>(null);
  const [hydrating, setHydrating] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [lastFinish, setLastFinish] = useState<FinishRecord | null>(null);
  const dataVersion = useDataVersion();

  useEffect(() => {
    if (!userId) {
      return;
    }
    let cancelled = false;

    const hydrate = async () => {
      try {
        const stored = await dataStore.loadActiveWorkout();
        if (cancelled) {
          return;
        }
        setState(stored);
      } catch {
        if (!cancelled) {
          setState(null);
        }
      } finally {
        if (!cancelled) {
          setHydrating(false);
          setNowMs(Date.now());
        }
      }
    };

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    if (hydrating || !userId) {
      return;
    }
    void dataStore.saveActiveWorkout(state).catch(() => undefined);
  }, [hydrating, state, userId]);

  // A sync pull can delete the active workout on another device; when that
  // happens the local active session is dropped too.
  useEffect(() => {
    if (hydrating || !userId || !state) {
      return;
    }
    const workoutId = state.workoutId;
    let cancelled = false;
    void dataStore
      .loadActiveWorkout()
      .then((stored) => {
        if (cancelled) {
          return;
        }
        if (!stored || stored.workoutId !== workoutId) {
          setState((current) =>
            current && current.workoutId === workoutId ? null : current,
          );
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [dataVersion, hydrating, state, userId]);

  const isRunning = state !== null && state.pausedAtMs === null;

  useEffect(() => {
    if (!isRunning) {
      return;
    }
    const update = () => setNowMs(Date.now());
    const interval = setInterval(update, 500);
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        update();
      }
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [isRunning]);

  const startWorkout = useCallback(
    async (exercises: Exercise[]) => {
      if (state !== null) {
        throw new Error("Finish or discard the active workout first.");
      }
      const now = new Date();
      const workout = await dataStore.createWorkout({
        performedAt: now.toISOString(),
      });
      const next: ActiveWorkoutState = {
        workoutId: workout.id,
        performedAt: workout.performedAt,
        startedAtMs: now.getTime(),
        pausedTotalMs: 0,
        pausedAtMs: null,
        exercises: exercises.map(toActiveExercise),
      };
      setState(next);
      setNowMs(now.getTime());
      setLastFinish(null);
      return next;
    },
    [state],
  );

  const addExercises = useCallback((exercises: Exercise[]) => {
    if (exercises.length === 0) {
      return;
    }
    setState((current) => {
      if (!current) {
        return current;
      }
      const existing = new Set(current.exercises.map((item) => item.id));
      const additions: ActiveExercise[] = [];
      for (const exercise of exercises) {
        if (!existing.has(exercise.id)) {
          existing.add(exercise.id);
          additions.push(toActiveExercise(exercise));
        }
      }
      if (additions.length === 0) {
        return current;
      }
      return {
        ...current,
        exercises: [...current.exercises, ...additions],
      };
    });
  }, []);

  const removeExercise = useCallback((exerciseId: string) => {
    setState((current) => {
      if (!current) {
        return current;
      }
      const exercises = current.exercises.filter(
        (exercise) => exercise.id !== exerciseId,
      );
      if (exercises.length === current.exercises.length) {
        return current;
      }
      return { ...current, exercises };
    });
  }, []);

  const pause = useCallback(() => {
    const pausedAt = Date.now();
    setNowMs(pausedAt);
    setState((current) => {
      if (!current || current.pausedAtMs !== null) {
        return current;
      }
      return { ...current, pausedAtMs: pausedAt };
    });
  }, []);

  const resume = useCallback(() => {
    const resumedAt = Date.now();
    setNowMs(resumedAt);
    setState((current) => {
      if (!current || current.pausedAtMs === null) {
        return current;
      }
      return {
        ...current,
        pausedTotalMs:
          current.pausedTotalMs +
          Math.max(0, resumedAt - current.pausedAtMs),
        pausedAtMs: null,
      };
    });
  }, []);

  const finishActiveWorkout = useCallback(async () => {
    if (!state) {
      throw new Error("No active workout.");
    }
    const now = Date.now();
    const reference = state.pausedAtMs ?? now;
    const elapsed = Math.max(
      0,
      reference - state.startedAtMs - state.pausedTotalMs,
    );
    const result = await dataStore.finishWorkout(state.workoutId, {
      finishedAt: new Date(now).toISOString(),
      durationMinutes: computeDurationMinutes(elapsed),
    });
    const record: FinishRecord = {
      workoutId: state.workoutId,
      result,
    };
    setLastFinish(record);
    setState(null);
    return record;
  }, [state]);

  const discardActiveWorkout = useCallback(async () => {
    const current = state;
    if (!current) {
      return;
    }
    await dataStore.deleteWorkout(current.workoutId);
    setState(null);
    setLastFinish((previous) =>
      previous?.workoutId === current.workoutId ? null : previous,
    );
  }, [state]);

  const recordFinishResult = useCallback((result: FinishResult | null) => {
    setLastFinish(result ? { workoutId: result.id, result } : null);
  }, []);

  const elapsedMs = state
    ? Math.max(
        0,
        (state.pausedAtMs ?? nowMs) - state.startedAtMs - state.pausedTotalMs,
      )
    : 0;
  const isPaused = state !== null && state.pausedAtMs !== null;

  const value = useMemo<ActiveWorkoutContextValue>(
    () => ({
      activeWorkout: state,
      elapsedMs,
      isPaused,
      hydrating,
      lastFinish,
      startWorkout,
      addExercises,
      removeExercise,
      pause,
      resume,
      finishActiveWorkout,
      discardActiveWorkout,
      recordFinishResult,
    }),
    [
      state,
      elapsedMs,
      isPaused,
      hydrating,
      lastFinish,
      startWorkout,
      addExercises,
      removeExercise,
      pause,
      resume,
      finishActiveWorkout,
      discardActiveWorkout,
      recordFinishResult,
    ],
  );

  return (
    <ActiveWorkoutContext.Provider value={value}>
      {children}
    </ActiveWorkoutContext.Provider>
  );
}

export function useActiveWorkout(): ActiveWorkoutContextValue {
  const value = useContext(ActiveWorkoutContext);
  if (!value) {
    throw new Error(
      "useActiveWorkout must be used inside ActiveWorkoutProvider",
    );
  }
  return value;
}
