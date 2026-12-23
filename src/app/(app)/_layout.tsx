import { Stack } from "expo-router";

import { ActiveWorkoutProvider } from "@/features/workouts/active-workout-provider";
import { useTheme } from "@/theme/theme-provider";

export default function AppLayout() {
  const { palette } = useTheme();

  return (
    <ActiveWorkoutProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette.bg },
          animation: "fade",
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="splits/[splitId]"
          options={{ animation: "slide_from_right" }}
        />
        <Stack.Screen
          name="workouts/active"
          options={{ animation: "slide_from_right" }}
        />
        <Stack.Screen
          name="workouts/[workoutId]"
          options={{ animation: "slide_from_right" }}
        />
      </Stack>
    </ActiveWorkoutProvider>
  );
}
