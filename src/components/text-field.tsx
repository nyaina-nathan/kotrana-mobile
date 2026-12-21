import Feather from "@expo/vector-icons/Feather";
import { forwardRef, useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from "react-native";

import { useTheme } from "@/theme/theme-provider";
import { fonts, space } from "@/theme/tokens";

type TextFieldProps = Omit<TextInputProps, "style" | "secureTextEntry"> & {
  label: string;
  error?: string;
  helper?: string;
  secure?: boolean;
};

export const TextField = forwardRef<TextInputInstance, TextFieldProps>(function TextField(
  {
    label,
    error,
    helper,
    secure = false,
    editable = true,
    onFocus,
    onBlur,
    ...inputProps
  },
  ref,
) {
  const { palette } = useTheme();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const supportText = error ?? helper;
  const borderColor = error
    ? palette.danger
    : focused
      ? palette.ink
      : palette.rule;

  return (
    <View style={[styles.root, !editable ? styles.disabled : null]}>
      <Text
        style={[styles.label, { color: palette.ink }]}
        maxFontSizeMultiplier={1.5}
      >
        {label}
      </Text>

      <View style={[styles.inputRow, { borderBottomColor: borderColor }]}>
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          accessibilityHint={supportText}
          accessibilityState={{ disabled: !editable }}
          editable={editable}
          placeholderTextColor={palette.inkMuted}
          selectionColor={palette.ink}
          cursorColor={palette.ink}
          underlineColorAndroid="transparent"
          secureTextEntry={secure && !revealed}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[
            styles.input,
            { color: palette.ink, textDecorationColor: palette.ink },
          ]}
          maxFontSizeMultiplier={1.6}
          {...inputProps}
        />

        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? "Hide password" : "Show password"}
            accessibilityState={{ disabled: !editable }}
            disabled={!editable}
            hitSlop={8}
            onPress={() => setRevealed((current) => !current)}
            style={({ pressed }) => [
              styles.eyeButton,
              Platform.OS === "web" ? styles.pointer : null,
              { opacity: pressed ? 0.55 : 1 },
            ]}
          >
            <Feather
              name={revealed ? "eye-off" : "eye"}
              size={19}
              color={palette.inkMuted}
            />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.supportRow}>
        {supportText ? (
          <>
            {error ? (
              <Feather
                name="alert-circle"
                size={13}
                color={palette.danger}
                style={styles.supportIcon}
              />
            ) : null}
            <Text
              accessibilityRole={error ? "alert" : undefined}
              accessibilityLiveRegion={error ? "polite" : undefined}
              style={[
                styles.supportText,
                { color: error ? palette.danger : palette.inkMuted },
              ]}
              maxFontSizeMultiplier={1.6}
            >
              {supportText}
            </Text>
          </>
        ) : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  root: {
    width: "100%",
  },
  disabled: {
    opacity: 0.55,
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
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 2,
    minHeight: 48,
  },
  input: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 0,
    paddingVertical: space.md,
    fontFamily: fonts.body,
    fontSize: 18,
    lineHeight: 24,
    ...Platform.select({
      web: { outlineStyle: "solid" as const, outlineWidth: 0 },
      default: {},
    }),
  },
  eyeButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "flex-end",
    marginRight: -6,
    paddingBottom: 2,
    borderRadius: 2,
  },
  pointer: {
    cursor: "pointer",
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
