import Feather from "@expo/vector-icons/Feather";
import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

type WorkoutTopBarProps = {
  label: string;
  onBack: () => void;
  backLabel?: string;
};

export function WorkoutTopBar({
  label,
  onBack,
  backLabel = "Back to workouts",
}: WorkoutTopBarProps) {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const gutter = wide ? 48 : 20;

  return (
    <View
      style={[
        styles.topBar,
        {
          paddingTop: Math.max(insets.top, 12),
          paddingLeft: Math.max(insets.left, gutter),
          paddingRight: Math.max(insets.right, gutter),
          backgroundColor: palette.bg,
          borderBottomColor: palette.ruleSoft,
        },
      ]}
    >
      <View style={styles.topBarInner}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          onPress={onBack}
          hitSlop={4}
          style={({ pressed }) => [
            styles.backButton,
            Platform.OS === "web" ? styles.pointer : null,
            {
              backgroundColor: palette.card,
              borderColor: palette.cardBorder,
              opacity: pressed ? 0.62 : 1,
            },
          ]}
        >
          <Feather name="arrow-left" size={19} color={palette.ink} />
        </Pressable>

        <Text
          style={[styles.topBarLabel, { color: palette.inkMuted }]}
          maxFontSizeMultiplier={1.4}
          numberOfLines={1}
        >
          {label}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    borderBottomWidth: 1,
    paddingBottom: space.md,
  },
  topBarInner: {
    width: "100%",
    maxWidth: 820,
    alignSelf: "center",
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  topBarLabel: {
    flex: 1,
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 1.4,
    lineHeight: 16,
    textTransform: "uppercase",
  },
  pointer: {
    cursor: "pointer",
  },
});
