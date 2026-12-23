import Feather from "@expo/vector-icons/Feather";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import {
  formatDurationMinutes,
  formatWorkoutDay,
  formatWorkoutTime,
} from "@/features/workouts/format";
import type { WorkoutListItem } from "@/lib/api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

type WorkoutCardProps = {
  workout: WorkoutListItem;
  onPress: (workout: WorkoutListItem) => void;
};

export function WorkoutCard({ workout, onPress }: WorkoutCardProps) {
  const { palette } = useTheme();
  const finished = workout.finishedAt !== null;
  const day = formatWorkoutDay(workout.performedAt);
  const time = formatWorkoutTime(workout.performedAt);
  const duration = finished
    ? formatDurationMinutes(workout.durationMinutes)
    : "In progress";
  const exerciseLabel = `${workout.exerciseCount} exercise${
    workout.exerciseCount === 1 ? "" : "s"
  }`;
  const setLabel = `${workout.setCount} set${workout.setCount === 1 ? "" : "s"}`;
  const statusLabel = finished ? `Duration ${duration}` : "In progress";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Workout on ${day} at ${time}. ${statusLabel}. ${exerciseLabel}, ${setLabel}.`}
      accessibilityHint="Opens workout details"
      onPress={() => onPress(workout)}
      style={({ pressed }) => [
        styles.card,
        Platform.OS === "web" ? styles.pointer : null,
        {
          backgroundColor: palette.card,
          borderColor: palette.cardBorder,
          shadowColor: palette.shadow,
          opacity: pressed ? 0.84 : 1,
          transform: [{ scale: pressed ? 0.995 : 1 }],
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.titleWrap}>
          <Text
            style={[styles.eyebrow, { color: palette.inkMuted }]}
            maxFontSizeMultiplier={1.4}
          >
            {finished ? "Finished" : "In progress"}
          </Text>
          <Text
            style={[styles.day, { color: palette.ink }]}
            maxFontSizeMultiplier={1.4}
            numberOfLines={1}
          >
            {day}
          </Text>
          <Text
            style={[styles.time, { color: palette.inkMuted }]}
            maxFontSizeMultiplier={1.4}
          >
            Started {time}
          </Text>
        </View>

        <View
          style={[
            styles.chevron,
            {
              backgroundColor: palette.surface,
              borderColor: palette.ruleSoft,
            },
          ]}
        >
          <Feather name="chevron-right" size={18} color={palette.inkMuted} />
        </View>
      </View>

      <View style={styles.metaRow}>
        <View style={styles.metaBlock}>
          <Text
            style={[styles.metaLabel, { color: palette.inkSubtle }]}
            maxFontSizeMultiplier={1.4}
          >
            Duration
          </Text>
          <Text
            style={[styles.metaValue, { color: palette.ink }]}
            maxFontSizeMultiplier={1.4}
          >
            {duration}
          </Text>
        </View>
        <View style={styles.metaBlock}>
          <Text
            style={[styles.metaLabel, { color: palette.inkSubtle }]}
            maxFontSizeMultiplier={1.4}
          >
            Volume
          </Text>
          <Text
            style={[styles.metaValue, { color: palette.ink }]}
            maxFontSizeMultiplier={1.4}
          >
            {exerciseLabel} · {setLabel}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: space.md,
    padding: space.lg,
    borderWidth: 1,
    borderRadius: radius.lg,
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },
  titleWrap: {
    flex: 1,
    minWidth: 0,
  },
  eyebrow: {
    fontFamily: fonts.monoMedium,
    fontSize: 9.5,
    letterSpacing: 1.2,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  day: {
    fontFamily: fonts.displaySemi,
    fontSize: 22,
    letterSpacing: -0.3,
    lineHeight: 27,
    marginTop: 2,
  },
  time: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
  },
  chevron: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  metaRow: {
    flexDirection: "row",
    gap: space.lg,
    paddingTop: space.xs,
  },
  metaBlock: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  metaLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 9,
    letterSpacing: 1.1,
    lineHeight: 13,
    textTransform: "uppercase",
  },
  metaValue: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 19,
  },
  pointer: {
    cursor: "pointer",
  },
});
