import { StyleSheet, Text, View } from "react-native";

import { fonts, space } from "@/theme/tokens";

type WordmarkProps = {
  color: string;
  compact?: boolean;
};

export function Wordmark({ color, compact = false }: WordmarkProps) {
  return (
    <View style={styles.root} accessibilityLabel="Kotrana">
      <View
        style={[
          styles.mark,
          { backgroundColor: color },
          compact ? styles.markCompact : null,
        ]}
      />
      <Text
        style={[
          styles.text,
          { color },
          compact ? styles.textCompact : null,
        ]}
        maxFontSizeMultiplier={1.4}
      >
        KOTRANA
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
  mark: {
    width: 11,
    height: 11,
  },
  markCompact: {
    width: 9,
    height: 9,
  },
  text: {
    fontFamily: fonts.display,
    fontSize: 16,
    letterSpacing: 2.4,
    lineHeight: 20,
  },
  textCompact: {
    fontSize: 14,
    letterSpacing: 2,
    lineHeight: 18,
  },
});
