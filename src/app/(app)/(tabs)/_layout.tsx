import Feather from "@expo/vector-icons/Feather";
import { Tabs } from "expo-router";
import { StyleSheet, View, type ColorValue } from "react-native";

import { useTheme } from "@/theme/theme-provider";
import { fonts } from "@/theme/tokens";

type TabIconProps = {
  name: "home" | "activity" | "list" | "calendar";
  color: ColorValue;
  focused: boolean;
};

function TabIcon({ name, color, focused }: TabIconProps) {
  const { palette } = useTheme();
  const iconColor = typeof color === "string" ? color : palette.ink;

  return (
    <View style={styles.iconWrap}>
      <View
        style={[
          styles.activeMark,
          { backgroundColor: focused ? palette.ink : "transparent" },
        ]}
      />
      <Feather name={name} size={19} color={iconColor} />
    </View>
  );
}

export default function TabsLayout() {
  const { palette } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: palette.bg },
        tabBarActiveTintColor: palette.ink,
        tabBarInactiveTintColor: palette.inkSubtle,
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: styles.label,
        tabBarStyle: {
          backgroundColor: palette.bg,
          borderTopColor: palette.ruleSoft,
          borderTopWidth: 1,
          elevation: 0,
          shadowOpacity: 0,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="home" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="workouts"
        options={{
          title: "Workouts",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="activity" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="exercises"
        options={{
          title: "Exercises",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="list" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="splits"
        options={{
          title: "Splits",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="calendar" color={color} focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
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
});
