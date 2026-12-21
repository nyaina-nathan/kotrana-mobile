import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppTopBar } from "@/components/app-top-bar";
import {
  formatLongDate,
  getLocalWeekday,
} from "@/features/home/date";
import {
  ActivityCard,
  BodyWeightCard,
  SplitCard,
} from "@/features/home/overview-cards";
import { useHomeData } from "@/features/home/use-home-data";
import { useTheme } from "@/theme/theme-provider";
import { fonts, space } from "@/theme/tokens";

export default function HomeScreen() {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const {
    splits,
    activity,
    range,
    refreshing,
    refresh,
    retrySplits,
    retryActivity,
  } = useHomeData();

  const now = new Date();
  const weekday = getLocalWeekday(now);
  const dateLine = formatLongDate(now);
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
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor={palette.ink}
            colors={[palette.ink]}
            progressBackgroundColor={palette.bg}
          />
        }
      >
        <View style={styles.inner}>
          <AppTopBar />

          <View style={styles.hero}>
            <View style={styles.dateRow}>
              <View
                style={[styles.dateMark, { backgroundColor: palette.ink }]}
              />
              <Text
                style={[styles.dateText, { color: palette.inkMuted }]}
                maxFontSizeMultiplier={1.4}
              >
                {dateLine}
              </Text>
            </View>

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
              Workouts
            </Text>
          </View>

          {wide ? (
            <View style={styles.wideGrid}>
              <View style={styles.wideSummary}>
                <SplitCard
                  resource={splits}
                  weekday={weekday}
                  onRetry={retrySplits}
                />
                <BodyWeightCard />
              </View>
              <ActivityCard
                resource={activity}
                range={range}
                onRetry={retryActivity}
                containerStyle={styles.wideActivity}
              />
            </View>
          ) : (
            <>
              <View style={styles.summaryRow}>
                <SplitCard
                  resource={splits}
                  weekday={weekday}
                  onRetry={retrySplits}
                  containerStyle={styles.summaryCard}
                />
                <BodyWeightCard containerStyle={styles.summaryCard} />
              </View>
              <ActivityCard
                resource={activity}
                range={range}
                onRetry={retryActivity}
                containerStyle={styles.activitySpacing}
              />
            </>
          )}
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
    marginTop: space.xxl,
    marginBottom: space.xl,
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },
  dateMark: {
    width: 9,
    height: 9,
  },
  dateText: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 1.5,
    lineHeight: 16,
  },
  title: {
    fontFamily: fonts.display,
    letterSpacing: -1.2,
    marginTop: space.md,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: space.md,
  },
  summaryCard: {
    flex: 1,
    minWidth: 0,
  },
  activitySpacing: {
    marginTop: space.md,
  },
  wideGrid: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: space.md,
  },
  wideSummary: {
    width: 340,
    gap: space.md,
  },
  wideActivity: {
    flex: 1,
    minWidth: 0,
  },
});
