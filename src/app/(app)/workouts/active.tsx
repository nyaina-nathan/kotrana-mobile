import Feather from "@expo/vector-icons/Feather";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppDialog, DialogButton } from "@/components/app-dialog";
import { Notice } from "@/components/notice";
import {
  useActiveWorkout,
  type ActiveWorkoutState,
} from "@/features/workouts/active-workout-provider";
import { formatElapsed } from "@/features/workouts/format";
import type {
  ExerciseMeta,
  ExerciseSetGroup,
  SetValues,
  WeightValues,
} from "@/features/workouts/types";
import { useWorkoutDetail } from "@/features/workouts/use-workout-detail";
import { WorkoutExercisePicker } from "@/features/workouts/workout-exercise-picker";
import { WorkoutSetsEditor } from "@/features/workouts/workout-sets-editor";
import { WorkoutTimer } from "@/features/workouts/workout-timer";
import { WorkoutTopBar } from "@/features/workouts/workout-top-bar";
import { describeWorkoutActionError } from "@/features/workouts/validation";
import type { Exercise, WorkoutSet } from "@/lib/api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

type ActiveWorkoutSessionProps = {
  activeWorkout: ActiveWorkoutState;
  onLeave: () => void;
};

function ActiveWorkoutSession({
  activeWorkout,
  onLeave,
}: ActiveWorkoutSessionProps) {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const {
    elapsedMs,
    isPaused,
    pause,
    resume,
    addExercises,
    removeExercise,
    finishActiveWorkout,
    discardActiveWorkout,
  } = useActiveWorkout();

  const {
    workout,
    exercises,
    loading,
    error: loadError,
    retry,
    addSet,
    updateSet,
    applyWeightToSets,
    deleteSet,
  } = useWorkoutDetail(activeWorkout.workoutId);

  const [addingExercise, setAddingExercise] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<{
    exercise: ExerciseMeta;
    sets: WorkoutSet[];
  } | null>(null);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const wide = width >= 900;
  const gutter = wide ? 48 : 20;

  const missingExercises = useMemo(() => {
    if (!workout || !exercises) {
      return [];
    }
    const known = new Set(activeWorkout.exercises.map((item) => item.id));
    const needed = new Set(workout.sets.map((set) => set.exerciseId));
    return exercises.filter(
      (exercise) => needed.has(exercise.id) && !known.has(exercise.id),
    );
  }, [activeWorkout.exercises, exercises, workout]);

  useEffect(() => {
    if (missingExercises.length > 0) {
      addExercises(missingExercises);
    }
  }, [addExercises, missingExercises]);

  const setsByExercise = useMemo(() => {
    const map = new Map<string, WorkoutSet[]>();
    for (const set of workout?.sets ?? []) {
      const existing = map.get(set.exerciseId);
      if (existing) {
        existing.push(set);
      } else {
        map.set(set.exerciseId, [set]);
      }
    }
    return map;
  }, [workout?.sets]);

  const groups = useMemo<ExerciseSetGroup[]>(
    () =>
      activeWorkout.exercises.map((exercise) => ({
        exercise,
        sets: setsByExercise.get(exercise.id) ?? [],
      })),
    [activeWorkout.exercises, setsByExercise],
  );

  const totalSets = workout?.sets.length ?? 0;
  const initialLoading = loading && workout === null;
  const controlsDisabled = finishing || discarding || removing;

  const handleAddExerciseConfirm = useCallback(
    async (selected: Exercise[]) => {
      addExercises(selected);
      setAddingExercise(false);
    },
    [addExercises],
  );

  const handleAddSet = useCallback(
    async (exercise: ExerciseMeta, values: SetValues) => {
      await addSet(exercise, values);
    },
    [addSet],
  );

  const handleUpdateSet = useCallback(
    async (exercise: ExerciseMeta, set: WorkoutSet, values: SetValues) => {
      await updateSet(exercise, set, values);
    },
    [updateSet],
  );

  const handleApplyWeightToSets = useCallback(
    async (
      exercise: ExerciseMeta,
      sets: WorkoutSet[],
      weight: WeightValues,
    ) => {
      await applyWeightToSets(exercise, sets, weight);
    },
    [applyWeightToSets],
  );

  const handleDeleteSet = useCallback(
    async (_exercise: ExerciseMeta, set: WorkoutSet) => {
      await deleteSet(set.id);
    },
    [deleteSet],
  );

  const handleRemoveRequest = useCallback(
    (exercise: ExerciseMeta, sets: WorkoutSet[]) => {
      setActionError(null);
      setRemoveError(null);
      if (sets.length === 0) {
        removeExercise(exercise.id);
        return;
      }
      setRemoveTarget({ exercise, sets });
    },
    [removeExercise],
  );

  const handleConfirmRemove = async () => {
    const target = removeTarget;
    if (!target || removing) {
      return;
    }
    setRemoving(true);
    setRemoveError(null);
    const remainingSets = [...target.sets];
    try {
      for (const set of target.sets) {
        await deleteSet(set.id);
        const index = remainingSets.findIndex(
          (item) => item.id === set.id,
        );
        if (index >= 0) {
          remainingSets.splice(index, 1);
        }
      }
      removeExercise(target.exercise.id);
      setRemoveTarget(null);
    } catch (error) {
      setRemoveError(
        describeWorkoutActionError(
          error,
          "Couldn't remove the exercise. Try again.",
        ),
      );
      if (remainingSets.length > 0) {
        setRemoveTarget({
          exercise: target.exercise,
          sets: remainingSets,
        });
      }
      void retry();
    } finally {
      setRemoving(false);
    }
  };

  const handleFinish = async () => {
    if (finishing) {
      return;
    }
    setFinishing(true);
    setActionError(null);
    try {
      const record = await finishActiveWorkout();
      router.replace({
        pathname: "/workouts/[workoutId]",
        params: { workoutId: record.workoutId, summary: "1" },
      });
    } catch (error) {
      setFinishOpen(false);
      setFinishing(false);
      setActionError(
        describeWorkoutActionError(
          error,
          "Couldn't finish the workout. Try again.",
        ),
      );
    }
  };

  const handleDiscard = async () => {
    if (discarding) {
      return;
    }
    setDiscarding(true);
    setActionError(null);
    try {
      await discardActiveWorkout();
      router.replace("/workouts");
    } catch (error) {
      setDiscardOpen(false);
      setDiscarding(false);
      setActionError(
        describeWorkoutActionError(
          error,
          "Couldn't discard the workout. Try again.",
        ),
      );
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <WorkoutTopBar label="Active workout" onBack={onLeave} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.content,
            {
              paddingTop: space.xl,
              paddingBottom: Math.max(insets.bottom, 24) + space.xl,
              paddingLeft: Math.max(insets.left, gutter),
              paddingRight: Math.max(insets.right, gutter),
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.inner}>
            <WorkoutTimer
              elapsedMs={elapsedMs}
              isPaused={isPaused}
              startedAt={activeWorkout.performedAt}
              onPause={pause}
              onResume={resume}
              disabled={controlsDisabled}
            />

            <View style={styles.sectionHeader}>
              <Text
                style={[styles.sectionLabel, { color: palette.inkMuted }]}
                maxFontSizeMultiplier={1.4}
              >
                Exercises
              </Text>
              {workout ? (
                <Text
                  style={[styles.sectionMeta, { color: palette.inkSubtle }]}
                  maxFontSizeMultiplier={1.4}
                >
                  {totalSets} set{totalSets === 1 ? "" : "s"} logged
                </Text>
              ) : null}
            </View>

            {initialLoading ? (
              <View style={styles.loadingBlock}>
                <ActivityIndicator size="small" color={palette.ink} />
                <Text
                  style={[styles.stateBody, { color: palette.inkMuted }]}
                  maxFontSizeMultiplier={1.5}
                >
                  Loading sets…
                </Text>
              </View>
            ) : loadError && workout === null ? (
              <View style={styles.loadErrorBlock}>
                <Notice tone="error" message={loadError} />
                <View style={styles.retryRow}>
                  <DialogButton
                    label="Retry"
                    variant="secondary"
                    onPress={() => void retry()}
                  />
                </View>
              </View>
            ) : (
              <WorkoutSetsEditor
                groups={groups}
                onAddSet={handleAddSet}
                onUpdateSet={handleUpdateSet}
                onDeleteSet={handleDeleteSet}
                onApplyWeightToSets={handleApplyWeightToSets}
                onRemoveExercise={handleRemoveRequest}
                disabled={controlsDisabled}
                emptyMessage="Add an exercise to start logging sets."
              />
            )}

            <View style={styles.addRow}>
              <DialogButton
                label="Add exercise"
                variant="secondary"
                disabled={controlsDisabled || initialLoading}
                onPress={() => setAddingExercise(true)}
              />
            </View>

            {actionError ? (
              <Notice tone="error" message={actionError} />
            ) : null}

            <View style={styles.finishWrap}>
              <DialogButton
                label="Finish workout"
                loadingLabel="Finishing…"
                loading={finishing}
                disabled={controlsDisabled || initialLoading}
                onPress={() => {
                  setActionError(null);
                  setFinishOpen(true);
                }}
              />
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Discard workout"
              accessibilityState={{ disabled: controlsDisabled }}
              disabled={controlsDisabled}
              onPress={() => {
                setActionError(null);
                setDiscardOpen(true);
              }}
              style={({ pressed }) => [
                styles.discardButton,
                Platform.OS === "web" ? styles.pointer : null,
                {
                  borderColor: palette.ruleSoft,
                  opacity: controlsDisabled ? 0.42 : pressed ? 0.62 : 1,
                },
              ]}
            >
              <Feather name="trash-2" size={15} color={palette.danger} />
              <Text
                style={[styles.discardLabel, { color: palette.danger }]}
                maxFontSizeMultiplier={1.4}
              >
                Discard workout
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {addingExercise ? (
        <WorkoutExercisePicker
          key="add-exercise"
          mode="add"
          excludeIds={activeWorkout.exercises.map((exercise) => exercise.id)}
          onClose={() => setAddingExercise(false)}
          onConfirm={handleAddExerciseConfirm}
        />
      ) : null}

      {finishOpen ? (
        <AppDialog
          visible
          eyebrow="Finish workout"
          title="End this session?"
          dismissible={!finishing}
          onRequestClose={() => {
            if (!finishing) {
              setFinishOpen(false);
            }
          }}
        >
          <View style={styles.dialogBody}>
            <Text
              style={[styles.dialogText, { color: palette.ink }]}
              maxFontSizeMultiplier={1.5}
            >
              Elapsed time {formatElapsed(elapsedMs)}
              {workout
                ? ` · ${totalSets} set${totalSets === 1 ? "" : "s"} logged`
                : ""}
              .
            </Text>
            {workout && totalSets === 0 ? (
              <Notice
                tone="info"
                message="No sets logged yet. You can still save the workout."
              />
            ) : (
              <Text
                style={[styles.dialogText, { color: palette.inkMuted }]}
                maxFontSizeMultiplier={1.5}
              >
                You can edit or add sets in the summary before leaving.
              </Text>
            )}
          </View>
          <View style={styles.dialogActions}>
            <DialogButton
              label="Cancel"
              variant="secondary"
              disabled={finishing}
              onPress={() => setFinishOpen(false)}
            />
            <DialogButton
              label="Finish workout"
              loadingLabel="Finishing…"
              loading={finishing}
              onPress={() => void handleFinish()}
            />
          </View>
        </AppDialog>
      ) : null}

      {discardOpen ? (
        <AppDialog
          visible
          eyebrow="Discard workout"
          title="Discard this workout?"
          dismissible={!discarding}
          onRequestClose={() => {
            if (!discarding) {
              setDiscardOpen(false);
            }
          }}
        >
          <View style={styles.dialogBody}>
            <Text
              style={[styles.dialogText, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.5}
            >
              This deletes the workout and all sets logged during this session.
              This can&apos;t be undone.
            </Text>
          </View>
          <View style={styles.dialogActions}>
            <DialogButton
              label="Cancel"
              variant="secondary"
              disabled={discarding}
              onPress={() => setDiscardOpen(false)}
            />
            <DialogButton
              label="Discard"
              variant="danger"
              loadingLabel="Discarding…"
              loading={discarding}
              onPress={() => void handleDiscard()}
            />
          </View>
        </AppDialog>
      ) : null}

      {removeTarget ? (
        <AppDialog
          visible
          eyebrow="Remove exercise"
          title={`Remove ${removeTarget.exercise.name}?`}
          dismissible={!removing}
          onRequestClose={() => {
            if (!removing) {
              setRemoveTarget(null);
            }
          }}
        >
          <View style={styles.dialogBody}>
            <Text
              style={[styles.dialogText, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.5}
            >
              This also deletes the{" "}
              {removeTarget.sets.length} logged set
              {removeTarget.sets.length === 1 ? "" : "s"} for this exercise.
            </Text>
            {removeError ? (
              <Notice tone="error" message={removeError} />
            ) : null}
          </View>
          <View style={styles.dialogActions}>
            <DialogButton
              label="Cancel"
              variant="secondary"
              disabled={removing}
              onPress={() => setRemoveTarget(null)}
            />
            <DialogButton
              label="Remove"
              variant="danger"
              loadingLabel="Removing…"
              loading={removing}
              onPress={() => void handleConfirmRemove()}
            />
          </View>
        </AppDialog>
      ) : null}
    </View>
  );
}

function StateButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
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
      <Feather name="arrow-left" size={14} color={palette.ink} />
      <Text
        style={[styles.stateButtonLabel, { color: palette.ink }]}
        maxFontSizeMultiplier={1.4}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function ActiveWorkoutScreen() {
  const { palette } = useTheme();
  const router = useRouter();
  const { activeWorkout, hydrating } = useActiveWorkout();

  const leave = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/workouts");
    }
  }, [router]);

  const goToWorkouts = useCallback(() => {
    router.replace("/workouts");
  }, [router]);

  if (activeWorkout) {
    return (
      <ActiveWorkoutSession
        key={activeWorkout.workoutId}
        activeWorkout={activeWorkout}
        onLeave={leave}
      />
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <WorkoutTopBar label="Active workout" onBack={leave} />
      <View style={styles.state}>
        {hydrating ? (
          <>
            <ActivityIndicator size="small" color={palette.ink} />
            <Text
              style={[styles.stateBody, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.5}
            >
              Restoring workout…
            </Text>
          </>
        ) : (
          <>
            <Feather name="activity" size={24} color={palette.inkMuted} />
            <Text
              style={[styles.stateTitle, { color: palette.ink }]}
              maxFontSizeMultiplier={1.4}
            >
              No active workout
            </Text>
            <Text
              style={[styles.stateBody, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.5}
            >
              Start a new workout from the Workouts tab.
            </Text>
            <StateButton label="Back to workouts" onPress={goToWorkouts} />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
  },
  inner: {
    width: "100%",
    maxWidth: 820,
    alignSelf: "center",
    gap: space.lg,
  },
  sectionHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
    marginTop: space.sm,
  },
  sectionLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 1.2,
    lineHeight: 16,
    textTransform: "uppercase",
  },
  sectionMeta: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  loadingBlock: {
    minHeight: 140,
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    paddingVertical: space.xl,
  },
  loadErrorBlock: {
    gap: space.sm,
  },
  retryRow: {
    flexDirection: "row",
  },
  stateBody: {
    maxWidth: 340,
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  addRow: {
    flexDirection: "row",
  },
  finishWrap: {
    flexDirection: "row",
    marginTop: space.sm,
  },
  discardButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    alignSelf: "center",
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
    marginTop: space.xs,
  },
  discardLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.1,
    lineHeight: 14,
    textTransform: "uppercase",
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
  dialogBody: {
    gap: space.md,
  },
  dialogText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 20,
  },
  dialogActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
  pointer: {
    cursor: "pointer",
  },
});
