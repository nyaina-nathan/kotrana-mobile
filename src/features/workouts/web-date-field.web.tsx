import Feather from "@expo/vector-icons/Feather";
import { useState, type CSSProperties } from "react";
import { StyleSheet, Text, View } from "react-native";

import { useTheme } from "@/theme/theme-provider";
import { fonts } from "@/theme/tokens";

export type WebDateFieldProps = {
  label: string;
  accessibilityLabel: string;
  value: string;
  max?: string;
  error?: string;
  onChangeText: (value: string) => void;
};

export function WebDateField({
  label,
  accessibilityLabel,
  value,
  max,
  error,
  onChangeText,
}: WebDateFieldProps) {
  const { palette } = useTheme();
  const [focused, setFocused] = useState(false);

  const inputStyle: CSSProperties = {
    boxSizing: "border-box",
    width: "100%",
    minWidth: 0,
    minHeight: 48,
    margin: 0,
    padding: 0,
    border: "none",
    outline: "none",
    background: "transparent",
    color: palette.ink,
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: "22px",
    colorScheme: palette.isDark ? "dark" : "light",
  };

  return (
    <View style={styles.root}>
      <Text
        style={[styles.label, { color: palette.ink }]}
        maxFontSizeMultiplier={1.5}
      >
        {label}
      </Text>

      <View
        style={[
          styles.inputRow,
          {
            borderBottomColor: error
              ? palette.danger
              : focused
                ? palette.ink
                : palette.rule,
          },
        ]}
      >
        <input
          type="date"
          aria-label={accessibilityLabel}
          aria-invalid={Boolean(error)}
          value={value}
          max={max}
          onChange={(event) => onChangeText(event.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={inputStyle}
        />
      </View>

      <View style={styles.supportRow}>
        {error ? (
          <>
            <Feather
              name="alert-circle"
              size={13}
              color={palette.danger}
              style={styles.supportIcon}
            />
            <Text
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              style={[styles.supportText, { color: palette.danger }]}
              maxFontSizeMultiplier={1.6}
            >
              {error}
            </Text>
          </>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: "100%",
  },
  label: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 1.2,
    lineHeight: 16,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  inputRow: {
    justifyContent: "center",
    borderBottomWidth: 2,
    minHeight: 48,
  },
  supportRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    minHeight: 22,
    paddingTop: 6,
  },
  supportIcon: {
    marginTop: 3,
  },
  supportText: {
    flex: 1,
    fontFamily: fonts.bodyMedium,
    fontSize: 13.5,
    lineHeight: 19,
  },
});
