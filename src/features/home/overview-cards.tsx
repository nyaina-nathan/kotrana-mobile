import Feather from "@expo/vector-icons/Feather";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import {
  buildActivityMonths,
  formatSplitLabel,
  formatWeekdayLabel,
  isRestLabel,
  type ActivityMonth,
  type ActivityRange,
} from "@/features/home/date";
import { formatDateLabel } from "@/features/body-weight/date";
import { latestBodyWeight } from "@/features/body-weight/entries";
import type { HomeResource } from "@/features/home/use-home-data";
import { useWeightUnit } from "@/features/preferences/weight-unit-provider";
import { formatWeightValue } from "@/features/workouts/weight";
import type {
  ActivityDay,
  BodyWeightEntry,
  Split,
  Weekday,
} from "@/lib/api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

function dotSize(count: number): number {
  if (count <= 0) {
    return 4;
  }
  if (count === 1) {
    return 6;
  }
  if (count === 2) {
    return 8;
  }
  return 10;
}

function RetryButton({ onRetry }: { onRetry: () => void }) {
  const { palette } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Retry"
      onPress={onRetry}
      style={({ pressed }) => [
        styles.retry,
        {
          borderColor: palette.rule,
          opacity: pressed ? 0.62 : 1,
        },
      ]}
    >
      <Feather name="refresh-cw" size={12} color={palette.ink} />
      <Text
        style={[styles.retryLabel, { color: palette.ink }]}
        maxFontSizeMultiplier={1.4}
      >
        Retry
      </Text>
    </Pressable>
  );
}

type CardStateProps = {
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  minHeight?: number;
};

function CardState({ loading, error, onRetry, minHeight = 104 }: CardStateProps) {
  const { palette } = useTheme();

  return (
    <View style={[styles.state, { minHeight }]}>
      {loading ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color={palette.ink} />
          <Text
            style={[styles.stateMessage, { color: palette.inkMuted }]}
            maxFontSizeMultiplier={1.5}
          >
            Loading…
          </Text>
        </View>
      ) : (
        <>
          <Text
            accessibilityRole="alert"
            style={[styles.stateMessage, { color: palette.inkMuted }]}
            maxFontSizeMultiplier={1.5}
          >
            {error}
          </Text>
          <RetryButton onRetry={onRetry} />
        </>
      )}
    </View>
  );
}

type SplitCardProps = {
  resource: HomeResource<Split[]>;
  weekday: Weekday;
  onRetry: () => void;
  containerStyle?: StyleProp<ViewStyle>;
};

export function SplitCard({
  resource,
  weekday,
  onRetry,
  containerStyle,
}: SplitCardProps) {
  const { palette } = useTheme();
  const activeSplit = resource.data?.find((split) => split.isActive) ?? null;
  const rawLabel = activeSplit ? activeSplit.days[weekday] : "";
  const rest = activeSplit ? isRestLabel(rawLabel) : false;
  const label = activeSplit ? formatSplitLabel(rawLabel) : "No active split";
  const muted = !activeSplit || rest;

  const weekdayLabel = formatWeekdayLabel(weekday);
  let meta = `Nothing scheduled for ${weekdayLabel}`;
  if (activeSplit) {
    meta = rest ? `${weekdayLabel} · recovery` : weekdayLabel;
  }

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: palette.surface, borderColor: palette.ruleSoft },
        containerStyle,
      ]}
    >
      <Text
        style={[styles.eyebrow, { color: palette.inkMuted }]}
        maxFontSizeMultiplier={1.4}
      >
        {"Today's split"}
      </Text>

      {resource.loading ? (
        <CardState loading error={null} onRetry={onRetry} />
      ) : resource.error ? (
        <CardState loading={false} error={resource.error} onRetry={onRetry} />
      ) : (
        <View style={styles.splitBody}>
          <Text
            style={[
              styles.splitLabel,
              { color: muted ? palette.inkMuted : palette.ink },
            ]}
            maxFontSizeMultiplier={1.3}
          >
            {label}
          </Text>
          <View style={styles.metaRow}>
            <View
              style={[
                styles.metaMark,
                {
                  backgroundColor: muted ? palette.inkSubtle : palette.ink,
                },
              ]}
            />
            <Text
              style={[styles.metaText, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.5}
            >
              {meta}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

type BodyWeightCardProps = {
  resource: HomeResource<BodyWeightEntry[]>;
  onRetry: () => void;
  containerStyle?: StyleProp<ViewStyle>;
};

export function BodyWeightCard({
  resource,
  onRetry,
  containerStyle,
}: BodyWeightCardProps) {
  const { palette } = useTheme();
  const { weightUnit } = useWeightUnit();
  const latest = latestBodyWeight(resource.data ?? []);
  const weight = latest
    ? formatWeightValue(latest.weightKg, weightUnit)
    : null;
  const dateLabel = latest ? formatDateLabel(latest.measuredOn) : null;

  return (
    <View
      accessible={weight !== null}
      accessibilityLabel={
        weight !== null
          ? `Body weight ${weight} ${weightUnit}, ${dateLabel}`
          : undefined
      }
      style={[
        styles.card,
        { backgroundColor: palette.surface, borderColor: palette.ruleSoft },
        containerStyle,
      ]}
    >
      <Text
        style={[styles.eyebrow, { color: palette.inkMuted }]}
        maxFontSizeMultiplier={1.4}
      >
        Body weight
      </Text>

      {resource.loading && !resource.data ? (
        <CardState loading error={null} onRetry={onRetry} />
      ) : resource.error && !resource.data ? (
        <CardState loading={false} error={resource.error} onRetry={onRetry} />
      ) : latest ? (
        <View style={styles.splitBody}>
          <Text
            style={[styles.weightValue, { color: palette.ink }]}
            maxFontSizeMultiplier={1.3}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.72}
          >
            {weight}
          </Text>
          <View style={styles.metaRow}>
            <View
              style={[styles.metaMark, { backgroundColor: palette.ink }]}
            />
            <Text
              style={[styles.metaText, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.5}
            >
              {`${weightUnit} · ${dateLabel}`}
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.splitBody}>
          <Text
            style={[styles.weightValue, { color: palette.ink }]}
            maxFontSizeMultiplier={1.3}
          >
            —
          </Text>
          <View style={styles.metaRow}>
            <View
              style={[styles.metaMark, { backgroundColor: palette.inkSubtle }]}
            />
            <Text
              style={[styles.metaText, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.5}
            >
              Not tracked yet
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

function MonthGrid({ month }: { month: ActivityMonth }) {
  const { palette } = useTheme();

  return (
    <View style={styles.month}>
      <Text
        style={[styles.monthLabel, { color: palette.inkMuted }]}
        maxFontSizeMultiplier={1.4}
      >
        {month.label}
      </Text>
      <View style={styles.weeks}>
        {month.weeks.map((week, weekIndex) => (
          <View key={weekIndex} style={styles.week}>
            {week.map((cell, dayIndex) => (
              <View key={`${weekIndex}-${dayIndex}`} style={styles.dayCell}>
                {cell && cell.count !== null ? (
                  <View
                    style={[
                      styles.dot,
                      {
                        width: dotSize(cell.count),
                        height: dotSize(cell.count),
                        backgroundColor:
                          cell.count > 0 ? palette.ink : palette.ruleSoft,
                      },
                    ]}
                  />
                ) : null}
              </View>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

const LEGEND_LEVELS = [
  { count: 0, label: "0" },
  { count: 1, label: "1" },
  { count: 2, label: "2" },
  { count: 3, label: "3+" },
] as const;

type ActivityCardProps = {
  resource: HomeResource<ActivityDay[]>;
  range: ActivityRange;
  onRetry: () => void;
  containerStyle?: StyleProp<ViewStyle>;
};

export function ActivityCard({
  resource,
  range,
  onRetry,
  containerStyle,
}: ActivityCardProps) {
  const { palette } = useTheme();
  const days = resource.data ?? [];
  const months = buildActivityMonths(range, days);
  const totalWorkouts = days.reduce((sum, day) => sum + day.count, 0);
  const activeDays = days.filter((day) => day.count > 0).length;
  const summary =
    totalWorkouts === 0
      ? "No workouts in this period"
      : `${totalWorkouts} workout${totalWorkouts === 1 ? "" : "s"} across ${activeDays} active day${activeDays === 1 ? "" : "s"}`;
  const periodLabel =
    range.months.length > 0
      ? `${range.months[0].label} — ${range.months[range.months.length - 1].label}`
      : "";

  return (
    <View
      style={[
        styles.activityCard,
        { backgroundColor: palette.surface, borderColor: palette.ruleSoft },
        containerStyle,
      ]}
    >
      <View style={styles.activityHeader}>
        <View style={styles.activityTitleWrap}>
          <Text
            style={[styles.eyebrow, { color: palette.inkMuted }]}
            maxFontSizeMultiplier={1.4}
          >
            Activity
          </Text>
          <Text
            style={[styles.activityTitle, { color: palette.ink }]}
            maxFontSizeMultiplier={1.4}
          >
            Last 3 months
          </Text>
        </View>
        <Text
          style={[styles.periodLabel, { color: palette.inkSubtle }]}
          maxFontSizeMultiplier={1.4}
        >
          {periodLabel}
        </Text>
      </View>

      {resource.loading ? (
        <CardState
          loading
          error={null}
          onRetry={onRetry}
          minHeight={208}
        />
      ) : resource.error ? (
        <CardState
          loading={false}
          error={resource.error}
          onRetry={onRetry}
          minHeight={208}
        />
      ) : (
        <>
          <View
            style={styles.monthsRow}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            aria-hidden
          >
            {months.map((month) => (
              <MonthGrid key={month.key} month={month} />
            ))}
          </View>

          <View style={styles.activityFooter}>
            <Text
              style={[styles.summaryText, { color: palette.ink }]}
              maxFontSizeMultiplier={1.5}
            >
              {summary}
            </Text>

            <View
              accessible
              accessibilityLabel="Legend: an empty square means no workouts. Larger squares mean one, two, or three or more workouts."
              style={styles.legend}
            >
              {LEGEND_LEVELS.map((level) => (
                <View key={level.label} style={styles.legendItem}>
                  <View
                    style={[
                      styles.dot,
                      {
                        width: dotSize(level.count),
                        height: dotSize(level.count),
                        backgroundColor:
                          level.count > 0 ? palette.ink : palette.ruleSoft,
                      },
                    ]}
                  />
                  <Text
                    style={[styles.legendLabel, { color: palette.inkMuted }]}
                    maxFontSizeMultiplier={1.4}
                  >
                    {level.label}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 184,
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: space.lg,
    justifyContent: "space-between",
  },
  eyebrow: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.4,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  state: {
    flex: 1,
    justifyContent: "center",
    alignItems: "flex-start",
    gap: space.sm,
    paddingTop: space.md,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
  stateMessage: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 20,
  },
  retry: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
  },
  retryLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.1,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  splitBody: {
    gap: space.md,
  },
  splitLabel: {
    fontFamily: fonts.display,
    fontSize: 25,
    letterSpacing: -0.4,
    lineHeight: 28,
  },
  weightValue: {
    fontFamily: fonts.display,
    fontSize: 40,
    letterSpacing: -0.8,
    lineHeight: 44,
    fontVariant: ["tabular-nums"],
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
  metaMark: {
    width: 6,
    height: 6,
  },
  metaText: {
    flexShrink: 1,
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1,
    lineHeight: 15,
    textTransform: "uppercase",
  },
  activityCard: {
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: space.lg,
    justifyContent: "space-between",
  },
  activityHeader: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: space.md,
  },
  activityTitleWrap: {
    flexShrink: 1,
  },
  activityTitle: {
    fontFamily: fonts.displaySemi,
    fontSize: 21,
    letterSpacing: -0.2,
    lineHeight: 25,
    marginTop: space.xs,
  },
  periodLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.1,
    lineHeight: 14,
  },
  monthsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: space.sm,
    marginTop: space.xl,
  },
  month: {
    flex: 1,
    maxWidth: 180,
    minWidth: 0,
  },
  monthLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.2,
    lineHeight: 14,
    marginBottom: space.sm,
  },
  weeks: {
    gap: 1,
  },
  week: {
    flexDirection: "row",
  },
  dayCell: {
    flex: 1,
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  activityFooter: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.md,
    marginTop: space.xl,
    paddingTop: space.md,
  },
  dot: {
    borderRadius: 1,
  },
  summaryText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    lineHeight: 18,
    flexShrink: 1,
  },
  legend: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  legendLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    lineHeight: 14,
  },
});
