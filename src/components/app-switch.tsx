import { Platform, Pressable, StyleSheet, View } from "react-native";

import { useTheme } from "@/theme/theme-provider";
import { radius } from "@/theme/tokens";

type AppSwitchProps = {
  value: boolean;
  onChange: (value: boolean) => void;
  accessibilityLabel: string;
  accessibilityHint?: string;
  disabled?: boolean;
};

export function AppSwitch({
  value,
  onChange,
  accessibilityLabel,
  accessibilityHint,
  disabled = false,
}: AppSwitchProps) {
  const { palette } = useTheme();

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ checked: value, disabled }}
      aria-checked={value}
      disabled={disabled}
      onPress={() => onChange(!value)}
      hitSlop={6}
      style={({ pressed }) => [
        styles.track,
        Platform.OS === "web" ? styles.pointer : null,
        {
          backgroundColor: value ? palette.ink : palette.ruleSoft,
          opacity: disabled ? 0.42 : pressed ? 0.74 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.thumb,
          {
            backgroundColor: palette.bg,
            borderColor: palette.ruleSoft,
            shadowColor: palette.shadow,
            transform: [{ translateX: value ? 22 : 0 }],
          },
        ]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: 52,
    height: 30,
    borderRadius: radius.pill,
    padding: 3,
    justifyContent: "center",
  },
  thumb: {
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    borderWidth: 1,
    shadowOpacity: 0.18,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  pointer: {
    cursor: "pointer",
  },
});
