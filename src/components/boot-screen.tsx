import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Notice } from "@/components/notice";
import { PrimaryButton } from "@/components/primary-button";
import { Wordmark } from "@/components/wordmark";
import { useTheme } from "@/theme/theme-provider";
import { fonts, space } from "@/theme/tokens";

type BootScreenProps = {
  error?: string | null;
  onRetry?: () => void;
};

export function BootScreen({ error, onRetry }: BootScreenProps) {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: palette.bg,
          paddingTop: Math.max(insets.top, 12) + space.lg,
          paddingBottom: Math.max(insets.bottom, 24) + space.lg,
        },
      ]}
    >
      <Wordmark color={palette.ink} />

      <View style={styles.center}>
        {error ? (
          <View style={styles.errorBox}>
            <Text
              accessibilityRole="header"
              style={[styles.heading, { color: palette.ink }]}
              maxFontSizeMultiplier={1.5}
            >
              Can’t reach the starting line.
            </Text>
            <Notice tone="error" message={error} />
            {onRetry ? (
              <View style={styles.retry}>
                <PrimaryButton
                  label="Try again"
                  loadingLabel="Checking…"
                  onPress={onRetry}
                />
              </View>
            ) : null}
          </View>
        ) : (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={palette.ink} />
            <Text
              style={[styles.loadingText, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.4}
            >
              CHECKING SESSION
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: space.xl,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorBox: {
    width: "100%",
    maxWidth: 400,
    gap: space.lg,
  },
  heading: {
    fontFamily: fonts.display,
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -0.5,
  },
  retry: {
    marginTop: space.xs,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },
  loadingText: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 1.5,
    lineHeight: 16,
  },
});
