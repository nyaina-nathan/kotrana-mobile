import {
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppTopBar } from "@/components/app-top-bar";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

type PlaceholderScreenProps = {
  eyebrow: string;
  title: string;
  description: string;
};

export function PlaceholderScreen({
  eyebrow,
  title,
  description,
}: PlaceholderScreenProps) {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const gutter = wide ? 48 : 20;
  const titleSize = wide
    ? 64
    : Math.min(52, Math.max(40, Math.round(width * 0.125)));

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, 12),
            paddingBottom: Math.max(insets.bottom, 24) + space.xl,
            paddingLeft: Math.max(insets.left, gutter),
            paddingRight: Math.max(insets.right, gutter),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.inner}>
          <AppTopBar />

          <View style={styles.hero}>
            <Text
              style={[styles.eyebrow, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.4}
            >
              {eyebrow}
            </Text>
            <Text
              accessibilityRole="header"
              style={[
                styles.title,
                {
                  color: palette.ink,
                  fontSize: titleSize,
                  lineHeight: Math.round(titleSize * 1.02),
                },
              ]}
              maxFontSizeMultiplier={1.4}
            >
              {title}
            </Text>
            <Text
              style={[styles.description, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.6}
            >
              {description}
            </Text>

            <View
              style={[
                styles.tag,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.ruleSoft,
                },
              ]}
            >
              <View
                style={[styles.tagMark, { backgroundColor: palette.ink }]}
              />
              <Text
                style={[styles.tagLabel, { color: palette.inkMuted }]}
                maxFontSizeMultiplier={1.4}
              >
                Coming soon
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  inner: {
    flex: 1,
    width: "100%",
    maxWidth: 1080,
    alignSelf: "center",
  },
  hero: {
    flex: 1,
    justifyContent: "center",
    paddingVertical: space.xxxl,
    maxWidth: 620,
  },
  eyebrow: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 1.5,
    lineHeight: 16,
    textTransform: "uppercase",
  },
  title: {
    fontFamily: fonts.display,
    letterSpacing: -1,
    marginTop: space.md,
  },
  description: {
    fontFamily: fonts.body,
    fontSize: 17,
    lineHeight: 25,
    marginTop: space.lg,
    maxWidth: 480,
  },
  tag: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    marginTop: space.xl,
  },
  tagMark: {
    width: 7,
    height: 7,
  },
  tagLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.3,
    lineHeight: 14,
    textTransform: "uppercase",
  },
});
