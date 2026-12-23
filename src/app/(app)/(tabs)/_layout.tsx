import { Tabs } from "expo-router";
import type { BottomTabBarProps } from "expo-router/js-tabs";

import { AppTabBar } from "@/components/app-tab-bar";
import { useTheme } from "@/theme/theme-provider";

function renderTabBar(props: BottomTabBarProps) {
  return <AppTabBar {...props} />;
}

export default function TabsLayout() {
  const { palette } = useTheme();

  return (
    <Tabs
      tabBar={renderTabBar}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: palette.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="workouts" options={{ title: "Workouts" }} />
      <Tabs.Screen name="exercises" options={{ title: "Exercises" }} />
      <Tabs.Screen name="splits" options={{ title: "Splits" }} />
    </Tabs>
  );
}
