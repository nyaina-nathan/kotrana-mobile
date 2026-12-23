import Feather from "@expo/vector-icons/Feather";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import {
  formatElapsed,
  formatWorkoutTime,
} from "@/features/workouts/format";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

type WorkoutTimerProps = {
  elapsedMs: number;
  isPaused: boolean;
  startedAt: string;
  onPause: () => void;
  onResume: () => void;
  disabled?: boolean;
};

export function WorkoutTimer({
  elapsedMs,
  isPaused,
  startedAt,
  onPause,
  onResume,
  disabled = false,
}: WorkoutTimerProps) {
  const { palette } = useTheme();
  const elapsed = formatElapsed(elapsedMs);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.surface,
          borderColor: palette.ruleSoft,
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.labelRow}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: isPaused ? palette.inkSubtle : palette.ink },
            ]}
          />
          <Text
            style={[styles.eyebrow, { color: palette.inkMuted }]}
            maxFontSizeMultiplier={1.4}
          >
            {isPaused ? "Paused" : "Elapsed time"}
          </Text>
        </View>
        <Text
          style={[styles.started, { color: palette.inkSubtle }]}
          maxFontSizeMultiplier={1.4}
        >
          Started {formatWorkoutTime(startedAt)}
        </Text>
      </View>

      <View style={styles.timerRow}>
        <Text
          accessibilityRole="timer"
          accessibilityLabel={`Elapsed time ${elapsed}${isPaused ? ", paused" : ""}`}
          style={[styles.time, { color: palette.ink }]}
          maxFontSizeMultiplier={1.2}
        >
          {elapsed}
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isPaused ? "Resume timer" : "Pause timer"}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={isPaused ? onResume : onPause}
          style={({ pressed }) => [
            styles.toggleButton,
            Platform.OS === "web" ? styles.pointer : null,
            {
              backgroundColor: palette.ink,
              borderColor: palette.ink,
              opacity: disabled ? 0.42 : pressed ? 0.78 : 1,
              transform: [{ scale: pressed ? 0.97 : 1 }],
            },
          ]}
        >
          <Feather
            name={isPaused ? "play" : "pause"}
            size={18}
            color={palette.bg}
          />
          <Text
            style={[styles.toggleLabel, { color: palette.bg }]}
            maxFontSizeMultiplier={1.4}
          >
            {isPaused ? "Resume" : "Pause"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.lg,
    gap: space.md,
  },
  topRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: radius.pill,
  },
  eyebrow: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.3,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  started: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  timerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.md,
  },
  time: {
    flexShrink: 1,
    fontFamily: fonts.display,
    fontSize: 52,
    letterSpacing: -1.2,
    lineHeight: 56,
    fontVariant: ["tabular-nums"],
  },
  toggleButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    paddingHorizontal: space.lg,
  },
  toggleLabel: {
    fontFamily: fonts.displaySemi,
    fontSize: 14,
    letterSpacing: 0.1,
    lineHeight: 19,
  },
  pointer: {
    cursor: "pointer",
  },
});
