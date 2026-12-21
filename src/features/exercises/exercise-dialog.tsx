import Feather from "@expo/vector-icons/Feather";
import type { ReactNode } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

type ExerciseDialogProps = {
  visible: boolean;
  eyebrow: string;
  title: string;
  dismissible?: boolean;
  onShow?: () => void;
  onRequestClose: () => void;
  children: ReactNode;
};

const keyboardBehavior =
  Platform.OS === "ios" ? "padding" : Platform.OS === "android" ? "height" : undefined;

export function ExerciseDialog({
  visible,
  eyebrow,
  title,
  dismissible = true,
  onShow,
  onRequestClose,
  children,
}: ExerciseDialogProps) {
  const { palette } = useTheme();
  const overlayColor = palette.isDark
    ? "rgba(0, 0, 0, 0.64)"
    : "rgba(19, 17, 18, 0.42)";

  const requestClose = () => {
    if (dismissible) {
      onRequestClose();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onShow={onShow}
      onRequestClose={requestClose}
    >
      <KeyboardAvoidingView
        style={[styles.overlay, { backgroundColor: overlayColor }]}
        behavior={keyboardBehavior}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <Pressable
            style={styles.backdrop}
            onPress={requestClose}
            accessible={false}
          >
            <Pressable
              style={[
                styles.sheet,
                {
                  backgroundColor: palette.card,
                  borderColor: palette.cardBorder,
                  shadowColor: palette.shadow,
                },
              ]}
              onPress={(event) => event.stopPropagation()}
              accessible={false}
            >
              <View style={styles.header}>
                <View style={styles.headerText}>
                  <Text
                    style={[styles.eyebrow, { color: palette.inkMuted }]}
                    maxFontSizeMultiplier={1.4}
                  >
                    {eyebrow}
                  </Text>
                  <Text
                    accessibilityRole="header"
                    style={[styles.title, { color: palette.ink }]}
                    maxFontSizeMultiplier={1.4}
                  >
                    {title}
                  </Text>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close dialog"
                  accessibilityState={{ disabled: !dismissible }}
                  disabled={!dismissible}
                  onPress={requestClose}
                  hitSlop={4}
                  style={({ pressed }) => [
                    styles.closeButton,
                    Platform.OS === "web" ? styles.pointer : null,
                    {
                      backgroundColor: palette.surface,
                      borderColor: palette.ruleSoft,
                      opacity: !dismissible ? 0.4 : pressed ? 0.6 : 1,
                    },
                  ]}
                >
                  <Feather name="x" size={18} color={palette.inkMuted} />
                </Pressable>
              </View>

              {children}
            </Pressable>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

type DialogButtonProps = {
  label: string;
  loadingLabel?: string;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "danger";
  onPress: () => void;
};

export function DialogButton({
  label,
  loadingLabel,
  loading = false,
  disabled = false,
  variant = "primary",
  onPress,
}: DialogButtonProps) {
  const { palette } = useTheme();
  const isDisabled = disabled || loading;

  const background =
    variant === "primary"
      ? palette.ink
      : variant === "danger"
        ? palette.danger
        : "transparent";
  const foreground = variant === "secondary" ? palette.ink : palette.bg;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={loading && loadingLabel ? loadingLabel : label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        Platform.OS === "web" ? styles.pointer : null,
        {
          backgroundColor: background,
          borderColor: variant === "secondary" ? palette.rule : "transparent",
          opacity: disabled ? 0.42 : pressed ? 0.68 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={foreground} />
      ) : null}
      <Text
        style={[styles.buttonLabel, { color: foreground }]}
        maxFontSizeMultiplier={1.4}
      >
        {loading && loadingLabel ? loadingLabel : label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  backdrop: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  sheet: {
    width: "100%",
    maxWidth: 440,
    gap: space.lg,
    padding: space.xl,
    borderWidth: 1,
    borderRadius: radius.lg,
    shadowOpacity: 0.2,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 14 },
    elevation: 10,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: space.md,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
    gap: space.xs,
  },
  eyebrow: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.4,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 25,
    letterSpacing: -0.4,
    lineHeight: 30,
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  button: {
    flex: 1,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1.5,
  },
  buttonLabel: {
    fontFamily: fonts.displaySemi,
    fontSize: 15,
    letterSpacing: 0.1,
    lineHeight: 20,
    textAlign: "center",
  },
  pointer: {
    cursor: "pointer",
  },
});
