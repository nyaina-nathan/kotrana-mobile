import Feather from "@expo/vector-icons/Feather";
import { useEffect, useState } from "react";
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
} from "react-native";

import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { useTheme } from "@/theme/theme-provider";

const TRACK_WIDTH = 60;
const TRACK_HEIGHT = 32;
const THUMB_SIZE = 22;
const THUMB_TRAVEL = 27;

export function ThemeToggle() {
  const { isDark, palette, toggleTheme } = useTheme();
  const reduceMotion = useReducedMotion();
  const [position] = useState(() => new Animated.Value(isDark ? 1 : 0));
  const [pressScale] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (reduceMotion) {
      position.setValue(isDark ? 1 : 0);
      return;
    }

    Animated.timing(position, {
      toValue: isDark ? 1 : 0,
      duration: 180,
      easing: Easing.bezier(0.23, 1, 0.32, 1),
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [isDark, position, reduceMotion]);

  const animatePress = (toValue: number) => {
    if (reduceMotion) {
      pressScale.setValue(toValue);
      return;
    }

    Animated.timing(pressScale, {
      toValue,
      duration: 120,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
    }).start();
  };

  const translateX = position.interpolate({
    inputRange: [0, 1],
    outputRange: [0, THUMB_TRAVEL],
  });
  const iconName = isDark ? "sun" : "moon";

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={
        isDark ? "Switch to light theme" : "Switch to dark theme"
      }
      accessibilityState={{ checked: isDark }}
      aria-checked={isDark}
      accessibilityHint="Switches the app between black and white themes"
      hitSlop={4}
      onPress={toggleTheme}
      onPressIn={() => animatePress(0.97)}
      onPressOut={() => animatePress(1)}
      style={[
        styles.pressable,
        Platform.OS === "web" ? styles.pressableWeb : null,
      ]}
    >
      <Animated.View
        style={[
          styles.track,
          { borderColor: palette.ink },
          { transform: [{ scale: pressScale }] },
        ]}
      >
        <Animated.View
          style={[
            styles.thumb,
            {
              backgroundColor: palette.ink,
              transform: [{ translateX }],
            },
          ]}
        >
          <Feather name={iconName} size={13} color={palette.bg} />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    width: 68,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 2,
  },
  pressableWeb: {
    cursor: "pointer",
  },
  track: {
    width: TRACK_WIDTH,
    height: TRACK_HEIGHT,
    borderWidth: 1.5,
    borderRadius: 2,
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
