import Feather from "@expo/vector-icons/Feather";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppTopBar } from "@/components/app-top-bar";
import { Notice } from "@/components/notice";
import { useActiveWorkout } from "@/features/workouts/active-workout-provider";
import { formatElapsed } from "@/features/workouts/format";
import { useWorkouts } from "@/features/workouts/use-workouts";
import { WorkoutCard } from "@/features/workouts/workout-card";
import { WorkoutDateFilter } from "@/features/workouts/workout-date-filter";
import {
  hasWorkoutDateRange,
  type WorkoutDateRange,
} from "@/features/workouts/workout-date-range";
import { WorkoutExercisePicker } from "@/features/workouts/workout-exercise-picker";
import type { Exercise, WorkoutListItem } from "@/lib/api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

function ListSeparator() {
  return <View style={styles.separator} />;
}

function LoadingState() {
  const { palette } = useTheme();

  return (
    <View style={styles.state}>
      <ActivityIndicator size="small" color={palette.ink} />
      <Text
        style={[styles.stateBody, { color: palette.inkMuted }]}
        maxFontSizeMultiplier={1.5}
      >
        Loading workouts…
      </Text>
    </View>
  );
}

function LoadErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  const { palette } = useTheme();

  return (
    <View style={styles.state}>
      <Feather name="alert-circle" size={24} color={palette.inkMuted} />
      <Text
        accessibilityRole="alert"
        style={[styles.stateBody, { color: palette.inkMuted }]}
        maxFontSizeMultiplier={1.5}
      >
        {message}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Retry loading workouts"
        onPress={onRetry}
        style={({ pressed }) => [
          styles.retryButton,
          Platform.OS === "web" ? styles.pointer : null,
          {
            borderColor: palette.rule,
            opacity: pressed ? 0.62 : 1,
          },
        ]}
      >
        <Feather name="refresh-cw" size={13} color={palette.ink} />
        <Text
          style={[styles.retryLabel, { color: palette.ink }]}
          maxFontSizeMultiplier={1.4}
        >
          Retry
        </Text>
      </Pressable>
    </View>
  );
}

function EmptyState({
  hasActive,
  filtered,
  onClearFilter,
}: {
  hasActive: boolean;
  filtered: boolean;
  onClearFilter: () => void;
}) {
  const { palette } = useTheme();

  return (
    <View style={styles.state}>
      <Feather
        name={filtered ? "calendar" : "activity"}
        size={24}
        color={palette.inkMuted}
      />
      <Text
        style={[styles.stateTitle, { color: palette.ink }]}
        maxFontSizeMultiplier={1.4}
      >
        {filtered
          ? "No workouts in this date range"
          : hasActive
            ? "No completed workouts yet"
            : "No workouts yet"}
      </Text>
      <Text
        style={[styles.stateBody, { color: palette.inkMuted }]}
        maxFontSizeMultiplier={1.5}
      >
        {filtered
          ? "Try different dates or clear the filter to see all workouts."
          : hasActive
            ? "Finish your active workout to see it in your history."
            : "Start a workout to log exercises and sets as you train."}
      </Text>
      {filtered ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear date range filter"
          onPress={onClearFilter}
          style={({ pressed }) => [
            styles.retryButton,
            Platform.OS === "web" ? styles.pointer : null,
            {
              borderColor: palette.rule,
              opacity: pressed ? 0.62 : 1,
            },
          ]}
        >
          <Feather name="x" size={13} color={palette.ink} />
          <Text
            style={[styles.retryLabel, { color: palette.ink }]}
            maxFontSizeMultiplier={1.4}
          >
            Clear filter
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function ActiveWorkoutBanner({ onPress }: { onPress: () => void }) {
  const { palette } = useTheme();
  const { activeWorkout, elapsedMs, isPaused } = useActiveWorkout();

  if (!activeWorkout) {
    return null;
  }

  const exerciseCount = activeWorkout.exercises.length;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Resume workout in progress. Elapsed time ${formatElapsed(elapsedMs)}${isPaused ? ", paused" : ""}.`}
      accessibilityHint="Opens the active workout timer"
      onPress={onPress}
      style={({ pressed }) => [
        styles.banner,
        Platform.OS === "web" ? styles.pointer : null,
        {
          backgroundColor: palette.card,
          borderColor: palette.ink,
          shadowColor: palette.shadow,
          opacity: pressed ? 0.84 : 1,
          transform: [{ scale: pressed ? 0.995 : 1 }],
        },
      ]}
    >
      <View style={styles.bannerMain}>
        <View style={styles.bannerLabelRow}>
          <View
            style={[
              styles.bannerDot,
              { backgroundColor: isPaused ? palette.inkSubtle : palette.ink },
            ]}
          />
          <Text
            style={[styles.bannerEyebrow, { color: palette.inkMuted }]}
            maxFontSizeMultiplier={1.4}
          >
            {isPaused ? "Workout paused" : "Workout in progress"}
          </Text>
        </View>
        <Text
          style={[styles.bannerTime, { color: palette.ink }]}
          maxFontSizeMultiplier={1.3}
        >
          {formatElapsed(elapsedMs)}
        </Text>
        <Text
          style={[styles.bannerMeta, { color: palette.inkMuted }]}
          maxFontSizeMultiplier={1.5}
        >
          {exerciseCount} exercise{exerciseCount === 1 ? "" : "s"} · Tap to
          resume
        </Text>
      </View>

      <View
        style={[styles.bannerAction, { backgroundColor: palette.ink }]}
      >
        <Feather name="play" size={18} color={palette.bg} />
      </View>
    </Pressable>
  );
}

function ListFooter({
  loadingMore,
  loadMoreError,
  onRetry,
}: {
  loadingMore: boolean;
  loadMoreError: string | null;
  onRetry: () => void;
}) {
  const { palette } = useTheme();

  if (loadingMore) {
    return (
      <View style={styles.footer}>
        <ActivityIndicator size="small" color={palette.ink} />
      </View>
    );
  }

  if (loadMoreError) {
    return (
      <View style={styles.footerError}>
        <Notice tone="error" message={loadMoreError} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retry loading more workouts"
          onPress={onRetry}
          style={({ pressed }) => [
            styles.retryButton,
            styles.footerRetry,
            Platform.OS === "web" ? styles.pointer : null,
            {
              borderColor: palette.rule,
              opacity: pressed ? 0.62 : 1,
            },
          ]}
        >
          <Feather name="refresh-cw" size={13} color={palette.ink} />
          <Text
            style={[styles.retryLabel, { color: palette.ink }]}
            maxFontSizeMultiplier={1.4}
          >
            Retry
          </Text>
        </Pressable>
      </View>
    );
  }

  return <View style={styles.footerSpace} />;
}

export default function WorkoutsScreen() {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const { activeWorkout, hydrating, startWorkout } = useActiveWorkout();
  const [dateRange, setDateRange] = useState<WorkoutDateRange | null>(null);
  const {
    workouts,
    loading,
    error,
    refreshing,
    refresh,
    retry,
    loadMore,
    loadingMore,
    loadMoreError,
    hasMore,
  } = useWorkouts(dateRange);

  const [pickerOpen, setPickerOpen] = useState(false);

  const wide = width >= 900;
  const gutter = wide ? 48 : 20;
  const titleSize = wide
    ? 64
    : Math.min(52, Math.max(40, Math.round(width * 0.125)));
  const list = activeWorkout
    ? (workouts ?? []).filter(
        (workout) => workout.id !== activeWorkout.workoutId,
      )
    : (workouts ?? []);
  const hasActive = activeWorkout !== null;
  const hasDateFilter = hasWorkoutDateRange(dateRange);

  const openWorkout = useCallback(
    (workout: WorkoutListItem) => {
      router.push({
        pathname: "/workouts/[workoutId]",
        params: { workoutId: workout.id },
      });
    },
    [router],
  );

  const openActive = useCallback(() => {
    router.push("/workouts/active");
  }, [router]);

  const handleStartConfirm = useCallback(
    async (exercises: Exercise[]) => {
      await startWorkout(exercises);
      setPickerOpen(false);
      router.push("/workouts/active");
    },
    [router, startWorkout],
  );

  const handlePrimaryPress = () => {
    if (hasActive) {
      openActive();
    } else if (!hydrating) {
      setPickerOpen(true);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <FlatList
        data={list}
        keyExtractor={(workout) => workout.id}
        renderItem={({ item }) => (
          <WorkoutCard workout={item} onPress={openWorkout} />
        )}
        ItemSeparatorComponent={ListSeparator}
        ListHeaderComponent={
          <View>
            <AppTopBar />

            <View style={styles.hero}>
              <View style={styles.titleRow}>
                <View style={styles.titleBlock}>
                  <Text
                    style={[styles.eyebrow, { color: palette.inkMuted }]}
                    maxFontSizeMultiplier={1.4}
                  >
                    02 / Workouts
                  </Text>
                  <Text
                    accessibilityRole="header"
                    style={[
                      styles.title,
                      {
                        color: palette.ink,
                        fontSize: titleSize,
                        lineHeight: Math.round(titleSize * 1.02),
                      },
                    ]}
                    maxFontSizeMultiplier={1.4}
                  >
                    Workouts
                  </Text>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    hasActive
                      ? "Resume workout"
                      : hydrating
                        ? "Loading active workout"
                        : "Start a new workout"
                  }
                  accessibilityState={{ disabled: hydrating && !hasActive }}
                  disabled={hydrating && !hasActive}
                  onPress={handlePrimaryPress}
                  style={({ pressed }) => [
                    styles.createButton,
                    Platform.OS === "web" ? styles.pointer : null,
                    {
                      backgroundColor: palette.ink,
                      shadowColor: palette.shadow,
                      opacity:
                        hydrating && !hasActive
                          ? 0.42
                          : pressed
                            ? 0.8
                            : 1,
                      transform: [{ scale: pressed ? 0.97 : 1 }],
                    },
                  ]}
                >
                  <Feather
                    name={hasActive ? "play" : "plus"}
                    size={19}
                    color={palette.bg}
                  />
                  <Text
                    style={[styles.createLabel, { color: palette.bg }]}
                    maxFontSizeMultiplier={1.4}
                  >
                    {hasActive ? "Resume" : "Start workout"}
                  </Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.filterBar}>
              <WorkoutDateFilter range={dateRange} onApply={setDateRange} />
            </View>

            {hasActive ? (
              <View style={styles.bannerWrap}>
                <ActiveWorkoutBanner onPress={openActive} />
              </View>
            ) : null}

            {error && workouts !== null ? (
              <View style={styles.notice}>
                <Notice tone="error" message={error} />
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <LoadingState />
          ) : error ? (
            <LoadErrorState message={error} onRetry={() => void retry()} />
          ) : (
            <EmptyState
              hasActive={hasActive}
              filtered={hasDateFilter}
              onClearFilter={() => setDateRange(null)}
            />
          )
        }
        ListFooterComponent={
          list.length > 0 ? (
            <ListFooter
              loadingMore={loadingMore}
              loadMoreError={loadMoreError}
              onRetry={() => void loadMore()}
            />
          ) : undefined
        }
        onEndReached={() => {
          if (hasMore && !loadingMore) {
            void loadMore();
          }
        }}
        onEndReachedThreshold={0.4}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, 12),
            paddingBottom: Math.max(insets.bottom, 24) + space.xl,
            paddingLeft: Math.max(insets.left, gutter),
            paddingRight: Math.max(insets.right, gutter),
          },
        ]}
        showsVerticalScrollIndicator={false}
        alwaysBounceVertical
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor={palette.ink}
            colors={[palette.ink]}
            progressBackgroundColor={palette.bg}
          />
        }
      />

      {pickerOpen ? (
        <WorkoutExercisePicker
          key="start-workout"
          mode="start"
          onClose={() => setPickerOpen(false)}
          onConfirm={handleStartConfirm}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 820,
    alignSelf: "center",
  },
  hero: {
    marginTop: space.xxl,
    marginBottom: space.xl,
  },
  titleRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: space.lg,
  },
  titleBlock: {
    flexShrink: 1,
  },
  eyebrow: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 1.5,
    lineHeight: 16,
    textTransform: "uppercase",
  },
  title: {
    fontFamily: fonts.display,
    letterSpacing: -1.2,
    marginTop: space.xs,
  },
  createButton: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    paddingHorizontal: space.xl,
    borderRadius: radius.pill,
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  createLabel: {
    fontFamily: fonts.displaySemi,
    fontSize: 15,
    letterSpacing: 0.1,
    lineHeight: 20,
  },
  filterBar: {
    marginBottom: space.lg,
  },
  bannerWrap: {
    marginBottom: space.lg,
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    borderWidth: 1.5,
    borderRadius: radius.lg,
    padding: space.lg,
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  bannerMain: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  bannerLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
  bannerDot: {
    width: 7,
    height: 7,
    borderRadius: radius.pill,
  },
  bannerEyebrow: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.2,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  bannerTime: {
    fontFamily: fonts.display,
    fontSize: 34,
    letterSpacing: -0.8,
    lineHeight: 38,
    fontVariant: ["tabular-nums"],
  },
  bannerMeta: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    lineHeight: 18,
  },
  bannerAction: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  notice: {
    marginBottom: space.lg,
  },
  separator: {
    height: space.md,
  },
  state: {
    minHeight: 260,
    alignItems: "center",
    justifyContent: "center",
    gap: space.md,
    paddingVertical: space.xxxl,
    paddingHorizontal: space.xl,
  },
  stateTitle: {
    fontFamily: fonts.displaySemi,
    fontSize: 20,
    letterSpacing: -0.2,
    lineHeight: 25,
    textAlign: "center",
  },
  stateBody: {
    maxWidth: 340,
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  retryButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    borderWidth: 1.5,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
  },
  footerRetry: {
    alignSelf: "flex-start",
  },
  retryLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.1,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  footer: {
    alignItems: "center",
    paddingVertical: space.lg,
  },
  footerError: {
    gap: space.sm,
    paddingVertical: space.lg,
  },
  footerSpace: {
    height: space.lg,
  },
  pointer: {
    cursor: "pointer",
  },
});
