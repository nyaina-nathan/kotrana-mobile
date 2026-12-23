import Feather from "@expo/vector-icons/Feather";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";

import { useActiveWorkout } from "@/features/workouts/active-workout-provider";
import { WorkoutExercisePicker } from "@/features/workouts/workout-exercise-picker";
import type { Exercise } from "@/lib/api";
import { useTheme } from "@/theme/theme-provider";
import { radius } from "@/theme/tokens";

export function StartWorkoutTabButton() {
  const { palette } = useTheme();
  const router = useRouter();
  const { activeWorkout, hydrating, startWorkout } = useActiveWorkout();
  const [pickerOpen, setPickerOpen] = useState(false);

  const hasActive = activeWorkout !== null;
  const disabled = hydrating && !hasActive;

  const openActive = useCallback(() => {
    router.push("/workouts/active");
  }, [router]);

  const handlePress = () => {
    if (hasActive) {
      openActive();
    } else if (!hydrating) {
      setPickerOpen(true);
    }
  };

  const handleStartConfirm = useCallback(
    async (exercises: Exercise[]) => {
      await startWorkout(exercises);
      setPickerOpen(false);
      router.push("/workouts/active");
    },
    [router, startWorkout],
  );

  const label = hasActive
    ? "Resume workout"
    : hydrating
      ? "Loading active workout"
      : "Start a new workout";

  return (
    <>
      <View style={styles.slot}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityHint={
            hasActive
              ? "Opens the active workout timer"
              : "Opens the exercise picker to start a workout"
          }
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={handlePress}
          style={({ pressed }) => [
            styles.button,
            Platform.OS === "web" ? styles.pointer : null,
            {
              backgroundColor: palette.ink,
              shadowColor: palette.shadow,
              opacity: disabled ? 0.42 : pressed ? 0.82 : 1,
              transform: [{ scale: pressed ? 0.95 : 1 }],
            },
          ]}
        >
          {hasActive ? (
            <Feather name="play" size={28} color={palette.bg} />
          ) : (
            <MaterialCommunityIcons
              name="arm-flex"
              size={32}
              color={palette.bg}
            />
          )}
        </Pressable>
      </View>

      {pickerOpen ? (
        <WorkoutExercisePicker
          key="start-workout"
          mode="start"
          onClose={() => setPickerOpen(false)}
          onConfirm={handleStartConfirm}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  slot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  button: {
    width: 58,
    height: 58,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 5,
  },
  pointer: {
    cursor: "pointer",
  },
});
