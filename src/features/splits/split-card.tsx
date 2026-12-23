import Feather from "@expo/vector-icons/Feather";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import {
  WEEKDAYS,
  WEEKDAY_SHORT_LABELS,
  countTrainingDays,
  formatSplitDate,
  formatSplitLabel,
  formatWeekdayLabel,
  getSplitSummary,
  isTrainingDay,
} from "@/features/splits/days";
import type { Split } from "@/lib/api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

type SplitCardProps = {
  split: Split;
  onPress: (split: Split) => void;
};

export function SplitCard({ split, onPress }: SplitCardProps) {
  const { palette } = useTheme();
  const summary = getSplitSummary(split.days);
  const trainingDays = countTrainingDays(split.days);
  const updated = formatSplitDate(split.updatedAt);
  const weekDescription = WEEKDAYS.map(
    (weekday) =>
      `${formatWeekdayLabel(weekday)}: ${formatSplitLabel(split.days[weekday])}`,
  ).join(", ");
  const statusLabel = split.isActive ? "Active split" : "Inactive split";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${split.name}. ${summary}. ${statusLabel}. ${weekDescription}.`}
      accessibilityHint="Opens split details"
      onPress={() => onPress(split)}
      style={({ pressed }) => [
        styles.card,
        Platform.OS === "web" ? styles.pointer : null,
        {
          backgroundColor: palette.card,
          borderColor: split.isActive ? palette.ink : palette.cardBorder,
          shadowColor: palette.shadow,
          opacity: pressed ? 0.84 : 1,
          transform: [{ scale: pressed ? 0.995 : 1 }],
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.titleWrap}>
          <View style={styles.statusRow}>
            {split.isActive ? (
              <View style={[styles.badge, { backgroundColor: palette.ink }]}>
                <Text
                  style={[styles.badgeLabel, { color: palette.bg }]}
                  maxFontSizeMultiplier={1.4}
                >
                  Active
                </Text>
              </View>
            ) : (
              <Text
                style={[styles.inactiveLabel, { color: palette.inkSubtle }]}
                maxFontSizeMultiplier={1.4}
              >
                Inactive
              </Text>
            )}
          </View>

          <Text
            style={[styles.name, { color: palette.ink }]}
            maxFontSizeMultiplier={1.4}
            numberOfLines={2}
          >
            {split.name}
          </Text>
          <Text
            style={[styles.summary, { color: palette.inkMuted }]}
            maxFontSizeMultiplier={1.4}
            numberOfLines={2}
          >
            {summary}
          </Text>
        </View>

        <View
          style={[
            styles.chevron,
            {
              backgroundColor: palette.surface,
              borderColor: palette.ruleSoft,
            },
          ]}
        >
          <Feather name="chevron-right" size={18} color={palette.inkMuted} />
        </View>
      </View>

      <View
        accessible={false}
        style={[
          styles.weekStrip,
          {
            backgroundColor: palette.surface,
            borderColor: palette.ruleSoft,
          },
        ]}
      >
        {WEEKDAYS.map((weekday) => {
          const training = isTrainingDay(split.days[weekday]);
          return (
            <View key={weekday} style={styles.dayCell}>
              <Text
                style={[
                  styles.dayLabel,
                  { color: training ? palette.ink : palette.inkSubtle },
                ]}
                maxFontSizeMultiplier={1.3}
              >
                {WEEKDAY_SHORT_LABELS[weekday]}
              </Text>
              <View
                style={[
                  styles.dot,
                  {
                    borderColor: training ? palette.ink : palette.rule,
                    backgroundColor: training ? palette.ink : "transparent",
                  },
                ]}
              />
            </View>
          );
        })}
      </View>

      <View style={styles.metaRow}>
        <Text
          style={[styles.metaText, { color: palette.inkMuted }]}
          maxFontSizeMultiplier={1.4}
        >
          {trainingDays} training day{trainingDays === 1 ? "" : "s"}
        </Text>
        {updated ? (
          <Text
            style={[styles.metaText, { color: palette.inkSubtle }]}
            maxFontSizeMultiplier={1.4}
          >
            Updated {updated}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: space.md,
    padding: space.lg,
    borderWidth: 1,
    borderRadius: radius.lg,
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },
  titleWrap: {
    flex: 1,
    minWidth: 0,
  },
  statusRow: {
    minHeight: 22,
    flexDirection: "row",
    alignItems: "center",
  },
  badge: {
    alignSelf: "flex-start",
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  badgeLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 9.5,
    letterSpacing: 1.2,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  inactiveLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 9.5,
    letterSpacing: 1.2,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  name: {
    fontFamily: fonts.displaySemi,
    fontSize: 22,
    letterSpacing: -0.3,
    lineHeight: 27,
    marginTop: 2,
  },
  summary: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 19,
    marginTop: 2,
  },
  chevron: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  weekStrip: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.sm,
    paddingVertical: 10,
  },
  dayCell: {
    flex: 1,
    alignItems: "center",
    gap: 6,
  },
  dayLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 9,
    letterSpacing: 0.8,
    lineHeight: 12,
    textTransform: "uppercase",
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: radius.pill,
    borderWidth: 1.5,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },
  metaText: {
    fontFamily: fonts.monoMedium,
    fontSize: 9.5,
    letterSpacing: 1,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  pointer: {
    cursor: "pointer",
  },
});
