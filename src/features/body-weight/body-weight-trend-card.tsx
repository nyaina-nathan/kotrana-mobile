import Feather from "@expo/vector-icons/Feather";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { BodyWeightChart } from "@/features/body-weight/body-weight-chart";
import { sortBodyWeights } from "@/features/body-weight/entries";
import type { HomeResource } from "@/features/home/use-home-data";
import { useWeightUnit } from "@/features/preferences/weight-unit-provider";
import {
  formatWeightValue,
  fromKilograms,
} from "@/features/workouts/weight";
import type { BodyWeightEntry } from "@/lib/api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

type BodyWeightTrendCardProps = {
  resource: HomeResource<BodyWeightEntry[]>;
  onRecord: () => void;
  onRetry: () => void;
  containerStyle?: StyleProp<ViewStyle>;
};

function formatChange(
  entries: BodyWeightEntry[],
  unit: "kg" | "lbs",
): string | null {
  if (entries.length < 2) {
    return null;
  }
  const first = entries[0];
  const last = entries[entries.length - 1];
  const difference =
    fromKilograms(last.weightKg, unit) - fromKilograms(first.weightKg, unit);
  const rounded = Number(Math.abs(difference).toFixed(1));
  if (rounded === 0) {
    return "No net change from the first reading";
  }
  const amount = formatWeightValue(
    Math.abs(last.weightKg - first.weightKg),
    unit,
  );
  return `${difference > 0 ? "Up" : "Down"} ${amount} ${unit} from the first reading`;
}

export function BodyWeightTrendCard({
  resource,
  onRecord,
  onRetry,
  containerStyle,
}: BodyWeightTrendCardProps) {
  const { palette } = useTheme();
  const { weightUnit } = useWeightUnit();
  const entries = sortBodyWeights(resource.data ?? []);
  const changeSummary = formatChange(entries, weightUnit);

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: palette.surface, borderColor: palette.ruleSoft },
        containerStyle,
      ]}
    >
      <View style={styles.header}>
        <View style={styles.titleWrap}>
          <Text
            style={[styles.eyebrow, { color: palette.inkMuted }]}
            maxFontSizeMultiplier={1.4}
          >
            {`Body weight · ${weightUnit}`}
          </Text>
          <Text
            style={[styles.title, { color: palette.ink }]}
            maxFontSizeMultiplier={1.4}
          >
            Trend
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Record body weight"
          onPress={onRecord}
          style={({ pressed }) => [
            styles.recordButton,
            Platform.OS === "web" ? styles.pointer : null,
            {
              borderColor: palette.rule,
              opacity: pressed ? 0.62 : 1,
            },
          ]}
        >
          <Feather name="plus" size={14} color={palette.ink} />
          <Text
            style={[styles.recordLabel, { color: palette.ink }]}
            maxFontSizeMultiplier={1.4}
          >
            Record
          </Text>
        </Pressable>
      </View>

      {resource.loading && !resource.data ? (
        <View style={styles.state}>
          <ActivityIndicator size="small" color={palette.ink} />
          <Text
            style={[styles.stateText, { color: palette.inkMuted }]}
            maxFontSizeMultiplier={1.5}
          >
            Loading your history…
          </Text>
        </View>
      ) : resource.error && !resource.data ? (
        <View style={styles.state}>
          <Text
            accessibilityRole="alert"
            style={[styles.stateText, { color: palette.inkMuted }]}
            maxFontSizeMultiplier={1.5}
          >
            {resource.error}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retry loading body weight"
            onPress={onRetry}
            style={({ pressed }) => [
              styles.recordButton,
              Platform.OS === "web" ? styles.pointer : null,
              {
                borderColor: palette.rule,
                opacity: pressed ? 0.62 : 1,
              },
            ]}
          >
            <Feather name="refresh-cw" size={12} color={palette.ink} />
            <Text
              style={[styles.recordLabel, { color: palette.ink }]}
              maxFontSizeMultiplier={1.4}
            >
              Retry
            </Text>
          </Pressable>
        </View>
      ) : entries.length === 0 ? (
        <View style={styles.empty}>
          <Text
            style={[styles.emptyTitle, { color: palette.ink }]}
            maxFontSizeMultiplier={1.4}
          >
            No readings yet
          </Text>
          <Text
            style={[styles.stateText, { color: palette.inkMuted }]}
            maxFontSizeMultiplier={1.5}
          >
            Record your weight today to start a trend. Your history will
            build from there.
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.chartWrap}>
            <BodyWeightChart entries={entries} unit={weightUnit} />
          </View>

          <View style={styles.footer}>
            <Text
              style={[styles.summaryText, { color: palette.ink }]}
              maxFontSizeMultiplier={1.5}
            >
              {changeSummary ??
                "Log another reading to see how your weight changes."}
            </Text>
            <Text
              style={[styles.countLabel, { color: palette.inkSubtle }]}
              maxFontSizeMultiplier={1.4}
            >
              {entries.length} {entries.length === 1 ? "reading" : "readings"}
            </Text>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: space.lg,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: space.md,
  },
  titleWrap: {
    flexShrink: 1,
  },
  eyebrow: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.4,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  title: {
    fontFamily: fonts.displaySemi,
    fontSize: 21,
    letterSpacing: -0.2,
    lineHeight: 25,
    marginTop: space.xs,
  },
  recordButton: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
  },
  recordLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.1,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  state: {
    minHeight: 150,
    alignItems: "flex-start",
    justifyContent: "center",
    gap: space.md,
    paddingTop: space.lg,
  },
  stateText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13.5,
    lineHeight: 19,
  },
  empty: {
    minHeight: 150,
    justifyContent: "center",
    gap: space.sm,
    paddingTop: space.lg,
  },
  emptyTitle: {
    fontFamily: fonts.displaySemi,
    fontSize: 18,
    letterSpacing: -0.1,
    lineHeight: 23,
  },
  chartWrap: {
    marginTop: space.lg,
  },
  footer: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
    marginTop: space.xs,
  },
  summaryText: {
    flexShrink: 1,
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    lineHeight: 18,
  },
  countLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.1,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  pointer: {
    cursor: "pointer",
  },
});
