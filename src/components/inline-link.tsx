import { Platform, Pressable, StyleSheet, Text } from "react-native";

import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

type InlineLinkProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  accessibilityHint?: string;
};

export function InlineLink({
  label,
  onPress,
  disabled = false,
  accessibilityHint,
}: InlineLinkProps) {
  const { palette } = useTheme();

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pressable,
        Platform.OS === "web" ? styles.pressableWeb : null,
        { opacity: disabled ? 0.45 : pressed ? 0.62 : 1 },
      ]}
    >
      <Text
        style={[
          styles.label,
          {
            color: palette.ink,
            textDecorationColor: palette.ink,
          },
        ]}
        maxFontSizeMultiplier={1.5}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    minHeight: 44,
    justifyContent: "center",
    borderRadius: radius.sm,
  },
  pressableWeb: {
    cursor: "pointer",
  },
  label: {
    fontFamily: fonts.displaySemi,
    fontSize: 15,
    lineHeight: 20,
    textDecorationLine: "underline",
    paddingHorizontal: 2,
    paddingVertical: space.xs,
  },
});
