import Feather from "@expo/vector-icons/Feather";
import { StyleSheet, Text, View } from "react-native";

import { useTheme } from "@/theme/theme-provider";
import { fonts, space } from "@/theme/tokens";

type NoticeProps = {
  tone?: "error" | "info";
  message: string;
};

export function Notice({ tone = "error", message }: NoticeProps) {
  const { palette } = useTheme();
  const isError = tone === "error";
  const color = isError ? palette.danger : palette.ink;

  return (
    <View
      accessibilityRole={isError ? "alert" : undefined}
      accessibilityLiveRegion={isError ? "assertive" : "polite"}
      style={[styles.root, { borderLeftColor: color }]}
    >
      <Feather
        name={isError ? "alert-circle" : "info"}
        size={17}
        color={color}
        style={styles.icon}
      />
      <Text
        style={[styles.message, { color }]}
        maxFontSizeMultiplier={1.6}
      >
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space.sm,
    borderLeftWidth: 3,
    paddingVertical: space.xs,
    paddingLeft: space.md,
    paddingRight: space.xs,
  },
  icon: {
    marginTop: 3,
  },
  message: {
    flex: 1,
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 20,
  },
});
