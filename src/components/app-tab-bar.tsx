import Feather from "@expo/vector-icons/Feather";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import type { ComponentProps, ReactNode } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { StartWorkoutTabButton } from "@/features/workouts/start-workout-tab-button";
import { useTheme } from "@/theme/theme-provider";
import { fonts } from "@/theme/tokens";

type FeatherName = ComponentProps<typeof Feather>["name"];

const TAB_META: Record<string, { label: string; icon: FeatherName }> = {
  index: { label: "Home", icon: "home" },
  workouts: { label: "Workouts", icon: "activity" },
  library: { label: "Library", icon: "book-open" },
  splits: { label: "Splits", icon: "calendar" },
};

export function AppTabBar({
  state,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const { palette } = useTheme();
  const focusedRoute = state.routes[state.index];
  const centerIndex = Math.ceil(state.routes.length / 2);

  const items: ReactNode[] = [];

  state.routes.forEach((route, index) => {
    if (index === centerIndex) {
      items.push(<StartWorkoutTabButton key="start-workout" />);
    }

    const meta = TAB_META[route.name] ?? {
      label: route.name,
      icon: "circle" as FeatherName,
    };
    const focused = route.key === focusedRoute?.key;

    const onPress = () => {
      const event = emitter.emit({
        type: "tabPress",
        target: route.key,
        canPreventDefault: true,
      });
      if (!focused && !event.defaultPrevented) {
        navigateToTab(route.key);
      }
    };

    const onLongPress = () => {
      emitter.emit({
        type: "tabLongPress",
        target: route.key,
      });
    };

    items.push(
      <Pressable
        key={route.key}
        accessibilityRole="tab"
        accessibilityLabel={meta.label}
        accessibilityState={{ selected: focused }}
        onPress={onPress}
        onLongPress={onLongPress}
        style={({ pressed }) => [
          styles.tab,
          Platform.OS === "web" ? styles.pointer : null,
          { opacity: pressed ? 0.68 : 1 },
        ]}
      >
        <View style={styles.iconWrap}>
          <View
            style={[
              styles.activeMark,
              { backgroundColor: focused ? palette.ink : "transparent" },
            ]}
          />
          <Feather
            name={meta.icon}
            size={19}
            color={focused ? palette.ink : palette.inkSubtle}
          />
        </View>
        <Text
          style={[
            styles.label,
            { color: focused ? palette.ink : palette.inkSubtle },
          ]}
          maxFontSizeMultiplier={1.4}
        >
          {meta.label}
        </Text>
      </Pressable>,
    );
  });

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: palette.bg,
          borderTopColor: palette.ruleSoft,
          paddingBottom: insets.bottom,
          paddingLeft: Math.max(insets.left, 4),
          paddingRight: Math.max(insets.right, 4),
        },
      ]}
    >
      <View role="tablist" style={styles.row}>
        {items}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderTopWidth: 1,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 64,
  },
  tab: {
    flex: 1,
    minHeight: 56,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    paddingVertical: 8,
  },
  iconWrap: {
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    paddingTop: 2,
  },
  activeMark: {
    width: 12,
    height: 2,
  },
  label: {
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
