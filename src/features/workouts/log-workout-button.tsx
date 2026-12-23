import Feather from "@expo/vector-icons/Feather";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

type LogWorkoutButtonProps = {
  onPress: () => void;
  containerStyle?: StyleProp<ViewStyle>;
};

export function LogWorkoutButton({
  onPress,
  containerStyle,
}: LogWorkoutButtonProps) {
  const { palette } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Log workout"
      accessibilityHint="Record a workout with its start and finish times and the exercises you did"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        Platform.OS === "web" ? styles.pointer : null,
        {
          backgroundColor: palette.ink,
          opacity: pressed ? 0.78 : 1,
        },
        containerStyle,
      ]}
    >
      <Feather name="plus" size={18} color={palette.bg} />
      <Text
        style={[styles.label, { color: palette.bg }]}
        maxFontSizeMultiplier={1.4}
      >
        Log workout
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    borderRadius: radius.sm,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  label: {
    fontFamily: fonts.displaySemi,
    fontSize: 16,
    letterSpacing: 0.3,
    lineHeight: 21,
  },
  pointer: {
    cursor: "pointer",
  },
});
