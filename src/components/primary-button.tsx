import Feather from "@expo/vector-icons/Feather";
import { useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

type PrimaryButtonProps = {
  label: string;
  loadingLabel: string;
  loading?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

export function PrimaryButton({
  label,
  loadingLabel,
  loading = false,
  disabled = false,
  onPress,
}: PrimaryButtonProps) {
  const { palette } = useTheme();
  const reduceMotion = useReducedMotion();
  const [scale] = useState(() => new Animated.Value(1));
  const isDisabled = disabled || loading;

  const animateScale = (toValue: number) => {
    if (reduceMotion) {
      scale.setValue(toValue);
      return;
    }
    Animated.timing(scale, {
      toValue,
      duration: 140,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
    }).start();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={loading ? loadingLabel : label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      onPressIn={() => animateScale(0.97)}
      onPressOut={() => animateScale(1)}
      style={[
        styles.pressable,
        Platform.OS === "web" ? styles.pressableWeb : null,
      ]}
    >
      <Animated.View
        style={[
          styles.surface,
          {
            backgroundColor: palette.ink,
            opacity: isDisabled ? 0.42 : 1,
            transform: [{ scale }],
          },
        ]}
      >
        <View style={styles.leading}>
          {loading ? (
            <ActivityIndicator size="small" color={palette.bg} />
          ) : null}
          <Text
            style={[styles.label, { color: palette.bg }]}
            maxFontSizeMultiplier={1.5}
          >
            {loading ? loadingLabel : label}
          </Text>
        </View>
        {!loading ? (
          <Feather name="arrow-right" size={20} color={palette.bg} />
        ) : null}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    width: "100%",
    borderRadius: radius.sm,
  },
  pressableWeb: {
    cursor: "pointer",
  },
  surface: {
    minHeight: 56,
    borderRadius: radius.sm,
    paddingHorizontal: space.xl,
    paddingVertical: space.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.lg,
  },
  leading: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    flexShrink: 1,
  },
  label: {
    fontFamily: fonts.displaySemi,
    fontSize: 17,
    letterSpacing: 0.3,
    lineHeight: 22,
  },
});
