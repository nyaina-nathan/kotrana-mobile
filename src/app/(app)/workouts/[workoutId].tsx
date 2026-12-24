import Feather from "@expo/vector-icons/Feather";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useRef } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Notice } from "@/components/notice";
import { useActiveWorkout } from "@/features/workouts/active-workout-provider";
import type {
  ExerciseMeta,
  SetValues,
  WeightValues,
} from "@/features/workouts/types";
import { useWorkoutDetail } from "@/features/workouts/use-workout-detail";
import { WorkoutDetailView } from "@/features/workouts/workout-detail-view";
import { WorkoutTopBar } from "@/features/workouts/workout-top-bar";
import { dataStore } from "@/lib/data/store";
import type { WorkoutSet } from "@/lib/api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

type StateActionProps = {
  label: string;
  icon: "refresh-cw" | "arrow-left";
  onPress: () => void;
};

function StateAction({ label, icon, onPress }: StateActionProps) {
  const { palette } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.stateButton,
        Platform.OS === "web" ? styles.pointer : null,
        {
          borderColor: palette.rule,
          opacity: pressed ? 0.62 : 1,
        },
      ]}
    >
      <Feather name={icon} size={14} color={palette.ink} />
      <Text
        style={[styles.stateButtonLabel, { color: palette.ink }]}
        maxFontSizeMultiplier={1.4}
      >
        {label}
      </Text>
    </Pressable>
  );
}

type DetailContentProps = {
  workoutId: string;
  summary: boolean;
};

function WorkoutDetailContent({ workoutId, summary }: DetailContentProps) {
  const { palette } = useTheme();
  const router = useRouter();
  const { lastFinish, recordFinishResult } = useActiveWorkout();
  const {
    workout,
    exercises,
    loading,
    error,
    notFound,
    retry,
    addSet,
    updateSet,
    applyWeightToSets,
    deleteSet,
  } = useWorkoutDetail(workoutId);

  const leaveDetail = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/workouts");
    }
  }, [router]);

  const goToWorkouts = useCallback(() => {
    router.replace("/workouts");
  }, [router]);

  const finishResult =
    lastFinish?.workoutId === workoutId ? lastFinish.result : null;
  const comparisonRequest = useRef(0);

  const refreshComparison = useCallback(async () => {
    if (!finishResult) {
      return;
    }
    const id = ++comparisonRequest.current;
    try {
      const result = await dataStore.computeFinishResult(workoutId);
      if (comparisonRequest.current === id) {
        recordFinishResult(result);
      }
    } catch {
      if (comparisonRequest.current === id) {
        recordFinishResult(null);
      }
    }
  }, [finishResult, recordFinishResult, workoutId]);

  const handleAddSet = useCallback(
    async (exercise: ExerciseMeta, values: SetValues) => {
      await addSet(exercise, values);
      await refreshComparison();
    },
    [addSet, refreshComparison],
  );

  const handleUpdateSet = useCallback(
    async (exercise: ExerciseMeta, set: WorkoutSet, values: SetValues) => {
      await updateSet(exercise, set, values);
      await refreshComparison();
    },
    [refreshComparison, updateSet],
  );

  const handleApplyWeightToSets = useCallback(
    async (
      exercise: ExerciseMeta,
      sets: WorkoutSet[],
      weight: WeightValues,
    ) => {
      await applyWeightToSets(exercise, sets, weight);
      await refreshComparison();
    },
    [applyWeightToSets, refreshComparison],
  );

  const handleDeleteSet = useCallback(
    async (_exercise: ExerciseMeta, set: WorkoutSet) => {
      await deleteSet(set.id);
      await refreshComparison();
    },
    [deleteSet, refreshComparison],
  );

  let content;
  if (loading && workout === null) {
    content = (
      <View style={styles.state}>
        <ActivityIndicator size="small" color={palette.ink} />
        <Text
          style={[styles.stateBody, { color: palette.inkMuted }]}
          maxFontSizeMultiplier={1.5}
        >
          Loading workout…
        </Text>
      </View>
    );
  } else if (notFound) {
    content = (
      <View style={styles.state}>
        <Feather name="activity" size={24} color={palette.inkMuted} />
        <Text
          style={[styles.stateTitle, { color: palette.ink }]}
          maxFontSizeMultiplier={1.4}
        >
          Workout not found
        </Text>
        <Text
          style={[styles.stateBody, { color: palette.inkMuted }]}
          maxFontSizeMultiplier={1.5}
        >
          This workout may have been deleted, or the link is incorrect.
        </Text>
        <StateAction
          label="Back to workouts"
          icon="arrow-left"
          onPress={goToWorkouts}
        />
      </View>
    );
  } else if (workout === null || exercises === null) {
    content = (
      <View style={styles.state}>
        <Feather name="alert-circle" size={24} color={palette.inkMuted} />
        <Text
          accessibilityRole="alert"
          style={[styles.stateBody, { color: palette.inkMuted }]}
          maxFontSizeMultiplier={1.5}
        >
          {error ?? "Couldn't load this workout. Try again."}
        </Text>
        <StateAction
          label="Retry"
          icon="refresh-cw"
          onPress={() => void retry()}
        />
      </View>
    );
  } else {
    content = (
      <View style={styles.loaded}>
        {error ? (
          <View style={styles.noticeWrap}>
            <Notice tone="error" message={error} />
          </View>
        ) : null}
        <WorkoutDetailView
          workout={workout}
          exercises={exercises}
          summary={summary}
          finishResult={finishResult}
          onDone={goToWorkouts}
          onAddSet={handleAddSet}
          onUpdateSet={handleUpdateSet}
          onDeleteSet={handleDeleteSet}
          onApplyWeightToSets={handleApplyWeightToSets}
        />
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <WorkoutTopBar
        label={summary ? "Workout summary" : "Workout details"}
        onBack={leaveDetail}
      />
      {content}
    </View>
  );
}

export default function WorkoutDetailScreen() {
  const { palette } = useTheme();
  const params = useLocalSearchParams<{
    workoutId?: string | string[];
    summary?: string | string[];
  }>();
  const workoutId = Array.isArray(params.workoutId)
    ? (params.workoutId[0] ?? "")
    : (params.workoutId ?? "");
  const summaryParam = Array.isArray(params.summary)
    ? params.summary[0]
    : params.summary;
  const summary = summaryParam === "1";

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <WorkoutDetailContent
        key={workoutId}
        workoutId={workoutId}
        summary={summary}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loaded: {
    flex: 1,
  },
  noticeWrap: {
    width: "100%",
    maxWidth: 820,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingTop: space.md,
  },
  state: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: space.md,
    paddingHorizontal: space.xl,
    paddingVertical: space.xxxl,
  },
  stateTitle: {
    fontFamily: fonts.displaySemi,
    fontSize: 24,
    letterSpacing: -0.3,
    lineHeight: 29,
    textAlign: "center",
  },
  stateBody: {
    maxWidth: 340,
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  stateButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    borderWidth: 1.5,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
  },
  stateButtonLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.1,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  pointer: {
    cursor: "pointer",
  },
});
