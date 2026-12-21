import { Stack } from "expo-router";

import { useTheme } from "@/theme/theme-provider";

export default function AppLayout() {
  const { palette } = useTheme();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: palette.bg },
        animation: "fade",
      }}
    >
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}
