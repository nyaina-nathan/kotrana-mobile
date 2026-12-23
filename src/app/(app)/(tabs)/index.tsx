import { useState } from "react";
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
import { BodyWeightTrendCard } from "@/features/body-weight/body-weight-trend-card";
import { LogBodyWeightModal } from "@/features/body-weight/log-body-weight-modal";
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
import { LogWorkoutButton } from "@/features/workouts/log-workout-button";
import { LogWorkoutModal } from "@/features/workouts/log-workout-modal";
import { useTheme } from "@/theme/theme-provider";
import { fonts, space } from "@/theme/tokens";

export default function HomeScreen() {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [logWorkoutVisible, setLogWorkoutVisible] = useState(false);
  const [logWeightVisible, setLogWeightVisible] = useState(false);
  const {
    splits,
    activity,
    bodyWeights,
    range,
    refreshing,
    refresh,
    retrySplits,
    retryActivity,
    retryBodyWeights,
  } = useHomeData();

  const handleWorkoutLogged = () => {
    void refresh();
  };

  const handleWeightRecorded = () => {
    void retryBodyWeights();
  };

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
            <>
              <View style={styles.wideGrid}>
                <View style={styles.wideSummary}>
                  <SplitCard
                    resource={splits}
                    weekday={weekday}
                    onRetry={retrySplits}
                  />
                  <BodyWeightCard
                    resource={bodyWeights}
                    onRetry={retryBodyWeights}
                  />
                </View>
                <View style={styles.wideActivity}>
                  <LogWorkoutButton
                    onPress={() => setLogWorkoutVisible(true)}
                  />
                  <ActivityCard
                    resource={activity}
                    range={range}
                    onRetry={retryActivity}
                    containerStyle={styles.wideActivityCard}
                  />
                </View>
              </View>
              <BodyWeightTrendCard
                resource={bodyWeights}
                onRecord={() => setLogWeightVisible(true)}
                onRetry={retryBodyWeights}
                containerStyle={styles.trendSpacing}
              />
            </>
          ) : (
            <>
              <View style={styles.summaryRow}>
                <SplitCard
                  resource={splits}
                  weekday={weekday}
                  onRetry={retrySplits}
                  containerStyle={styles.summaryCard}
                />
                <BodyWeightCard
                  resource={bodyWeights}
                  onRetry={retryBodyWeights}
                  containerStyle={styles.summaryCard}
                />
              </View>
              <BodyWeightTrendCard
                resource={bodyWeights}
                onRecord={() => setLogWeightVisible(true)}
                onRetry={retryBodyWeights}
                containerStyle={styles.trendSpacing}
              />
              <LogWorkoutButton
                onPress={() => setLogWorkoutVisible(true)}
                containerStyle={styles.logWorkoutButton}
              />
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

      {logWorkoutVisible ? (
        <LogWorkoutModal
          onClose={() => setLogWorkoutVisible(false)}
          onLogged={handleWorkoutLogged}
        />
      ) : null}

      {logWeightVisible ? (
        <LogBodyWeightModal
          onClose={() => setLogWeightVisible(false)}
          onRecorded={handleWeightRecorded}
        />
      ) : null}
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
  trendSpacing: {
    marginTop: space.md,
  },
  logWorkoutButton: {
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
    gap: space.md,
  },
  wideActivityCard: {
    flex: 1,
  },
});
