import Feather from "@expo/vector-icons/Feather";
import { useMemo } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DialogButton } from "@/components/app-dialog";
import {
  formatDurationMinutes,
  formatExerciseComparison,
  formatWorkoutDateTime,
  formatWorkoutDay,
} from "@/features/workouts/format";
import type {
  ExerciseSetGroup,
  SetValues,
  WeightValues,
} from "@/features/workouts/types";
import { WorkoutSetsEditor } from "@/features/workouts/workout-sets-editor";
import type {
  Exercise,
  FinishResult,
  TrackingType,
  WorkoutDetail,
  WorkoutSet,
} from "@/lib/api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

type WorkoutDetailViewProps = {
  workout: WorkoutDetail;
  exercises: Exercise[];
  summary: boolean;
  finishResult: FinishResult | null;
  onDone: () => void;
  onAddSet: (
    exercise: ExerciseSetGroup["exercise"],
    values: SetValues,
  ) => Promise<void>;
  onUpdateSet: (
    exercise: ExerciseSetGroup["exercise"],
    set: WorkoutSet,
    values: SetValues,
  ) => Promise<void>;
  onDeleteSet: (
    exercise: ExerciseSetGroup["exercise"],
    set: WorkoutSet,
  ) => Promise<void>;
  onApplyWeightToSets: (
    exercise: ExerciseSetGroup["exercise"],
    sets: WorkoutSet[],
    weight: WeightValues,
  ) => Promise<void>;
};

function MetaRow({ label, value }: { label: string; value: string }) {
  const { palette } = useTheme();

  return (
    <View style={styles.metaRow}>
      <Text
        style={[styles.metaKey, { color: palette.inkMuted }]}
        maxFontSizeMultiplier={1.4}
      >
        {label}
      </Text>
      <Text
        style={[styles.metaValue, { color: palette.ink }]}
        maxFontSizeMultiplier={1.5}
      >
        {value}
      </Text>
    </View>
  );
}

export function WorkoutDetailView({
  workout,
  exercises,
  summary,
  finishResult,
  onDone,
  onAddSet,
  onUpdateSet,
  onDeleteSet,
  onApplyWeightToSets,
}: WorkoutDetailViewProps) {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const gutter = wide ? 48 : 20;
  const titleSize = wide
    ? 56
    : Math.min(44, Math.max(34, Math.round(width * 0.11)));

  const groups = useMemo<ExerciseSetGroup[]>(() => {
    const exerciseById = new Map(exercises.map((item) => [item.id, item]));
    const order: string[] = [];
    const setsByExercise = new Map<string, WorkoutSet[]>();
    for (const set of workout.sets) {
      const existing = setsByExercise.get(set.exerciseId);
      if (existing) {
        existing.push(set);
      } else {
        order.push(set.exerciseId);
        setsByExercise.set(set.exerciseId, [set]);
      }
    }

    return order.map((exerciseId) => {
      const sets = setsByExercise.get(exerciseId) ?? [];
      const found = exerciseById.get(exerciseId);
      const inferredType: TrackingType = sets.some(
        (set) => set.reps !== null,
      )
        ? "reps"
        : "duration";
      const exercise = found
        ? {
            id: found.id,
            name: found.name,
            trackingType: found.trackingType,
          }
        : {
            id: exerciseId,
            name: "Archived exercise",
            trackingType: inferredType,
          };
      const comparison = finishResult?.exercises.find(
        (entry) => entry.exerciseId === exerciseId,
      );
      return {
        exercise,
        sets,
        caption: comparison
          ? formatExerciseComparison(comparison)
          : undefined,
      };
    });
  }, [exercises, finishResult, workout.sets]);

  const finished = workout.finishedAt !== null;
  const exerciseCount = groups.length;
  const setCount = workout.sets.length;
  const notes = workout.notes?.trim() ?? "";

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: space.xl,
          paddingBottom: Math.max(insets.bottom, 24) + space.xl,
          paddingLeft: Math.max(insets.left, gutter),
          paddingRight: Math.max(insets.right, gutter),
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.inner}>
        <View style={styles.hero}>
          <Text
            style={[styles.eyebrow, { color: palette.inkMuted }]}
            maxFontSizeMultiplier={1.4}
          >
            {summary ? "Workout complete" : "Workout"}
          </Text>
          <Text
            accessibilityRole="header"
            style={[
              styles.title,
              {
                color: palette.ink,
                fontSize: titleSize,
                lineHeight: Math.round(titleSize * 1.04),
              },
            ]}
            maxFontSizeMultiplier={1.4}
          >
            {summary
              ? "Session complete"
              : formatWorkoutDay(workout.performedAt)}
          </Text>
        </View>

        {summary ? (
          <View style={styles.completeRow}>
            <View
              style={[
                styles.completeBadge,
                { backgroundColor: palette.ink },
              ]}
            >
              <Feather name="check" size={14} color={palette.bg} />
              <Text
                style={[styles.completeLabel, { color: palette.bg }]}
                maxFontSizeMultiplier={1.4}
              >
                Saved
              </Text>
            </View>
            <Text
              style={[styles.completeHint, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.5}
            >
              Edit or add sets below before you leave.
            </Text>
          </View>
        ) : null}

        <View
          style={[
            styles.metaCard,
            {
              backgroundColor: palette.card,
              borderColor: palette.cardBorder,
              shadowColor: palette.shadow,
            },
          ]}
        >
          <MetaRow
            label="Started"
            value={formatWorkoutDateTime(workout.performedAt)}
          />
          <MetaRow
            label="Finished"
            value={
              workout.finishedAt
                ? formatWorkoutDateTime(workout.finishedAt)
                : "In progress"
            }
          />
          <MetaRow
            label="Duration"
            value={
              finished
                ? formatDurationMinutes(workout.durationMinutes)
                : "In progress"
            }
          />
          <MetaRow
            label="Volume"
            value={`${exerciseCount} exercise${
              exerciseCount === 1 ? "" : "s"
            } · ${setCount} set${setCount === 1 ? "" : "s"}`}
          />
          {notes.length > 0 ? <MetaRow label="Notes" value={notes} /> : null}
        </View>

        <View style={styles.section}>
          <Text
            style={[styles.sectionLabel, { color: palette.inkMuted }]}
            maxFontSizeMultiplier={1.4}
          >
            Exercises
          </Text>
          <WorkoutSetsEditor
            groups={groups}
            onAddSet={onAddSet}
            onUpdateSet={onUpdateSet}
            onDeleteSet={onDeleteSet}
            onApplyWeightToSets={onApplyWeightToSets}
            emptyMessage="No sets recorded for this workout."
          />
        </View>

        {summary ? (
          <View style={styles.doneRow}>
            <DialogButton label="Done" onPress={onDone} />
          </View>
        ) : null}

        {!summary ? (
          <View style={styles.footerMark}>
            <Feather name="activity" size={14} color={palette.inkSubtle} />
            <Text
              style={[styles.footerText, { color: palette.inkSubtle }]}
              maxFontSizeMultiplier={1.4}
            >
              Workout history
            </Text>
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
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
  hero: {
    gap: space.xs,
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
    letterSpacing: -1,
  },
  completeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: space.md,
  },
  completeBadge: {
    minHeight: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  completeLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 9.5,
    letterSpacing: 1.2,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  completeHint: {
    flexShrink: 1,
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    lineHeight: 18,
  },
  metaCard: {
    gap: space.sm,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: space.lg,
    shadowOpacity: 0.07,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: space.md,
    minHeight: 22,
  },
  metaKey: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.1,
    lineHeight: 15,
    textTransform: "uppercase",
  },
  metaValue: {
    flexShrink: 1,
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "right",
  },
  section: {
    gap: space.md,
    marginTop: space.sm,
  },
  sectionLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 1.2,
    lineHeight: 16,
    textTransform: "uppercase",
  },
  doneRow: {
    flexDirection: "row",
    marginTop: space.sm,
  },
  footerMark: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    marginTop: space.lg,
    paddingTop: space.md,
  },
  footerText: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.1,
    lineHeight: 14,
    textTransform: "uppercase",
  },
});
