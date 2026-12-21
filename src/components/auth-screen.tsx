import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemeToggle } from "@/components/theme-toggle";
import { Wordmark } from "@/components/wordmark";
import { useTheme } from "@/theme/theme-provider";
import { fonts, space } from "@/theme/tokens";

type AuthScreenProps = {
  eyebrow: string;
  title: string;
  description: string;
  posterTitle: string;
  posterNote: string;
  posterIndex: string;
  children: ReactNode;
  footer: ReactNode;
};

const WIDE_BREAKPOINT = 880;

function headingSize(width: number, wide: boolean): number {
  if (wide) {
    return width >= 1280 ? 48 : 40;
  }
  return Math.min(52, Math.max(38, Math.round(width * 0.12)));
}

export function AuthScreen({
  eyebrow,
  title,
  description,
  posterTitle,
  posterNote,
  posterIndex,
  children,
  footer,
}: AuthScreenProps) {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wide = width >= WIDE_BREAKPOINT;
  const titleSize = headingSize(width, wide);
  const posterSize = Math.min(86, Math.max(54, Math.round(width * 0.062)));

  const scrollProps = {
    keyboardShouldPersistTaps: "handled" as const,
    showsVerticalScrollIndicator: false,
    automaticallyAdjustKeyboardInsets: Platform.OS === "ios",
    contentInsetAdjustmentBehavior: "never" as const,
  };

  const keyboardBehavior =
    Platform.OS === "ios" ? "padding" : Platform.OS === "android" ? "height" : undefined;

  if (wide) {
    return (
      <View style={[styles.root, { backgroundColor: palette.bg }]}>
        <View style={styles.wideRow}>
          <View
            style={[
              styles.poster,
              {
                backgroundColor: palette.ink,
                paddingTop: Math.max(insets.top, 40) + space.lg,
                paddingBottom: Math.max(insets.bottom, 40) + space.lg,
                paddingLeft: Math.max(insets.left, 48) + space.lg,
                paddingRight: 48,
              },
            ]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            aria-hidden
          >
            <Wordmark color={palette.bg} />

            <View style={styles.posterBody}>
              <Text
                style={[styles.posterEyebrow, { color: palette.bg }]}
                maxFontSizeMultiplier={1.4}
              >
                EXERCISE LOG
              </Text>
              <Text
                style={[
                  styles.posterTitle,
                  {
                    color: palette.bg,
                    fontSize: posterSize,
                    lineHeight: Math.round(posterSize * 0.96),
                  },
                ]}
                maxFontSizeMultiplier={1.3}
              >
                {posterTitle}
              </Text>
              <Text
                style={[styles.posterNote, { color: palette.bg }]}
                maxFontSizeMultiplier={1.5}
              >
                {posterNote}
              </Text>
            </View>

            <View style={styles.posterFooter}>
              <View
                style={[styles.posterRule, { backgroundColor: palette.bg }]}
              />
              <View style={styles.posterFooterRow}>
                <Text
                  style={[styles.posterMeta, { color: palette.bg }]}
                  maxFontSizeMultiplier={1.4}
                >
                  SET / LOG / REPEAT
                </Text>
                <Text
                  style={[styles.posterMeta, { color: palette.bg }]}
                  maxFontSizeMultiplier={1.4}
                >
                  {posterIndex}
                </Text>
              </View>
            </View>
        </View>

          <KeyboardAvoidingView
            style={[styles.formPanel, { backgroundColor: palette.bg }]}
            behavior={keyboardBehavior}
          >
            <ScrollView
              {...scrollProps}
              contentContainerStyle={[
                styles.wideScrollContent,
                {
                  paddingTop: Math.max(insets.top, 24),
                  paddingBottom: Math.max(insets.bottom, 24) + space.xl,
                  paddingRight: Math.max(insets.right, 48),
                },
              ]}
            >
              <View style={styles.wideTopBar}>
                <Text
                  style={[styles.eyebrow, { color: palette.inkMuted }]}
                  maxFontSizeMultiplier={1.4}
                >
                  {eyebrow}
                </Text>
                <ThemeToggle />
              </View>

              <View style={styles.wideFormCenter}>
                <View style={styles.formColumn}>
                  <Text
                    accessibilityRole="header"
                    style={[
                      styles.formTitle,
                      {
                        color: palette.ink,
                        fontSize: titleSize,
                        lineHeight: Math.round(titleSize * 1.02),
                      },
                    ]}
                    maxFontSizeMultiplier={1.5}
                  >
                    {title}
                  </Text>
                  <Text
                    style={[styles.description, { color: palette.inkMuted }]}
                    maxFontSizeMultiplier={1.6}
                  >
                    {description}
                  </Text>
                  {children}
                  {footer}
                </View>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <KeyboardAvoidingView style={styles.root} behavior={keyboardBehavior}>
        <ScrollView
          {...scrollProps}
          contentContainerStyle={[
            styles.mobileScrollContent,
            {
              paddingTop: Math.max(insets.top, 12),
              paddingBottom: Math.max(insets.bottom, 24) + space.lg,
              paddingLeft: Math.max(insets.left, 24),
              paddingRight: Math.max(insets.right, 24),
            },
          ]}
        >
          <View style={styles.mobileTopBar}>
            <Wordmark color={palette.ink} />
            <ThemeToggle />
          </View>

          <View style={styles.mobileIntro}>
            <Text
              style={[styles.eyebrow, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.4}
            >
              {eyebrow}
            </Text>
            <Text
              accessibilityRole="header"
              style={[
                styles.formTitle,
                {
                  color: palette.ink,
                  fontSize: titleSize,
                  lineHeight: Math.round(titleSize * 1.02),
                },
              ]}
              maxFontSizeMultiplier={1.5}
            >
              {title}
            </Text>
            <Text
              style={[styles.description, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.6}
            >
              {description}
            </Text>
          </View>

          <View style={styles.mobileForm}>
            {children}
            {footer}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  wideRow: {
    flex: 1,
    flexDirection: "row",
  },
  poster: {
    flex: 0.95,
    minWidth: 0,
  },
  posterBody: {
    flex: 1,
    justifyContent: "flex-end",
    paddingBottom: space.xxxl,
  },
  posterEyebrow: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 1.6,
    lineHeight: 16,
    marginBottom: space.lg,
    opacity: 0.68,
  },
  posterTitle: {
    fontFamily: fonts.display,
    letterSpacing: -1,
    maxWidth: 560,
  },
  posterNote: {
    fontFamily: fonts.body,
    fontSize: 17,
    lineHeight: 25,
    marginTop: space.xl,
    maxWidth: 420,
    opacity: 0.76,
  },
  posterFooter: {
    gap: space.md,
  },
  posterRule: {
    height: 1,
    opacity: 0.28,
  },
  posterFooterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: space.lg,
  },
  posterMeta: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 1.4,
    lineHeight: 16,
    opacity: 0.62,
  },
  formPanel: {
    flex: 1.05,
    minWidth: 0,
  },
  wideScrollContent: {
    flexGrow: 1,
    paddingLeft: 48,
  },
  wideTopBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.lg,
  },
  wideFormCenter: {
    flex: 1,
    justifyContent: "center",
    paddingVertical: space.xxl,
  },
  formColumn: {
    width: "100%",
    maxWidth: 420,
  },
  formTitle: {
    fontFamily: fonts.display,
    letterSpacing: -0.7,
  },
  description: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 24,
    marginTop: space.md,
    marginBottom: space.xxl,
    maxWidth: 420,
  },
  eyebrow: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 1.4,
    lineHeight: 16,
    textTransform: "uppercase",
  },
  mobileScrollContent: {
    flexGrow: 1,
  },
  mobileTopBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 44,
    marginBottom: space.xxl,
  },
  mobileIntro: {
    marginBottom: space.xl,
  },
  mobileForm: {
    width: "100%",
  },
});
