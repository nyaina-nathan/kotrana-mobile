import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Line, Polyline, Text as SvgText } from "react-native-svg";

import {
  dayNumber,
  formatDateLabel,
  formatShortDate,
} from "@/features/body-weight/date";
import { formatWeightValue, fromKilograms } from "@/features/workouts/weight";
import type { BodyWeightEntry, WeightUnit } from "@/lib/api";
import { useTheme } from "@/theme/theme-provider";
import { fonts } from "@/theme/tokens";

const CHART_HEIGHT = 190;
const MARGIN = { top: 16, right: 14, bottom: 26, left: 48 };
const DAY_OFFSET = 7;

type BodyWeightChartProps = {
  entries: BodyWeightEntry[];
  unit: WeightUnit;
};

function formatTick(value: number): string {
  return String(Number(value.toFixed(1)));
}

function buildAccessibilityLabel(
  entries: BodyWeightEntry[],
  unit: WeightUnit,
): string {
  const first = entries[0];
  const last = entries[entries.length - 1];
  const firstWeight = formatWeightValue(first.weightKg, unit);
  const lastWeight = formatWeightValue(last.weightKg, unit);
  const firstDate = formatDateLabel(first.measuredOn);
  const lastDate = formatDateLabel(last.measuredOn);

  if (entries.length === 1) {
    return `Body weight trend. One reading of ${firstWeight} ${unit} on ${firstDate}.`;
  }

  const difference =
    fromKilograms(last.weightKg, unit) - fromKilograms(first.weightKg, unit);
  const roundedChange = Number(Math.abs(difference).toFixed(1));
  let changeText = "no change";
  if (roundedChange > 0) {
    changeText = `${difference > 0 ? "up" : "down"} ${formatWeightValue(
      Math.abs(last.weightKg - first.weightKg),
      unit,
    )} ${unit}`;
  }

  return `Body weight trend. ${entries.length} readings, from ${firstWeight} ${unit} on ${firstDate} to ${lastWeight} ${unit} on ${lastDate}. Change: ${changeText}.`;
}

export function BodyWeightChart({ entries, unit }: BodyWeightChartProps) {
  const { palette } = useTheme();
  const [width, setWidth] = useState(0);

  const plotWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const plotHeight = CHART_HEIGHT - MARGIN.top - MARGIN.bottom;

  const values = entries.map((entry) => fromKilograms(entry.weightKg, unit));
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const span = maxValue - minValue;
  const padding = span === 0 ? (unit === "kg" ? 0.5 : 1) : span * 0.14;
  const yMin = Math.max(0, minValue - padding);
  const yMax = maxValue + padding;
  const ySpan = yMax - yMin || 1;

  const days = entries.map((entry) => dayNumber(entry.measuredOn));
  const minDay = Math.min(...days);
  const maxDay = Math.max(...days);

  const dayCounts = new Map<string, number>();
  for (const entry of entries) {
    dayCounts.set(entry.measuredOn, (dayCounts.get(entry.measuredOn) ?? 0) + 1);
  }
  const daySeen = new Map<string, number>();
  const points = entries.map((entry, index) => {
    const seen = daySeen.get(entry.measuredOn) ?? 0;
    daySeen.set(entry.measuredOn, seen + 1);
    const count = dayCounts.get(entry.measuredOn) ?? 1;

    let baseX: number;
    if (maxDay === minDay) {
      baseX = MARGIN.left + plotWidth / 2;
    } else {
      baseX =
        MARGIN.left + ((days[index] - minDay) / (maxDay - minDay)) * plotWidth;
    }
    const offset = (seen - (count - 1) / 2) * DAY_OFFSET;
    const x = Math.min(
      MARGIN.left + plotWidth,
      Math.max(MARGIN.left, baseX + offset),
    );
    const y =
      MARGIN.top + ((yMax - values[index]) / ySpan) * plotHeight;
    return { x, y };
  });

  const yTicks = [yMax, (yMin + yMax) / 2, yMin];
  const polylinePoints = points.map((point) => `${point.x},${point.y}`).join(" ");
  const latest = points[points.length - 1];
  const firstDate = entries[0].measuredOn;
  const lastDate = entries[entries.length - 1].measuredOn;

  return (
    <View
      style={styles.root}
      onLayout={(event) => {
        const nextWidth = Math.round(event.nativeEvent.layout.width);
        if (nextWidth > 0 && nextWidth !== width) {
          setWidth(nextWidth);
        }
      }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={buildAccessibilityLabel(entries, unit)}
    >
      {width > 0 ? (
        <Svg width={width} height={CHART_HEIGHT}>
          {yTicks.map((_, index) => {
            const y = MARGIN.top + (index / (yTicks.length - 1)) * plotHeight;
            return (
              <Line
                key={`grid-${index}`}
                x1={MARGIN.left}
                x2={MARGIN.left + plotWidth}
                y1={y}
                y2={y}
                stroke={palette.ruleSoft}
                strokeWidth={1}
              />
            );
          })}

          {yTicks.map((tick, index) => {
            const y = MARGIN.top + (index / (yTicks.length - 1)) * plotHeight;
            return (
              <SvgText
                key={`tick-${index}`}
                x={MARGIN.left - 8}
                y={y + 3}
                fill={palette.inkMuted}
                fontFamily={fonts.mono}
                fontSize={10}
                textAnchor="end"
              >
                {formatTick(tick)}
              </SvgText>
            );
          })}

          {points.length > 1 ? (
            <Polyline
              points={polylinePoints}
              fill="none"
              stroke={palette.ink}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ) : null}

          {points.map((point, index) => (
            <Circle
              key={entries[index].id}
              cx={point.x}
              cy={point.y}
              r={3}
              fill={palette.ink}
              opacity={0.78}
            />
          ))}

          <Circle
            cx={latest.x}
            cy={latest.y}
            r={7}
            fill="none"
            stroke={palette.ink}
            strokeWidth={1}
            opacity={0.35}
          />
          <Circle
            cx={latest.x}
            cy={latest.y}
            r={4}
            fill={palette.ink}
          />

          {firstDate === lastDate ? (
            <SvgText
              x={MARGIN.left + plotWidth / 2}
              y={CHART_HEIGHT - 6}
              fill={palette.inkMuted}
              fontFamily={fonts.mono}
              fontSize={10}
              textAnchor="middle"
            >
              {formatShortDate(firstDate)}
            </SvgText>
          ) : (
            <>
              <SvgText
                x={MARGIN.left}
                y={CHART_HEIGHT - 6}
                fill={palette.inkMuted}
                fontFamily={fonts.mono}
                fontSize={10}
                textAnchor="start"
              >
                {formatShortDate(firstDate)}
              </SvgText>
              <SvgText
                x={MARGIN.left + plotWidth}
                y={CHART_HEIGHT - 6}
                fill={palette.inkMuted}
                fontFamily={fonts.mono}
                fontSize={10}
                textAnchor="end"
              >
                {formatShortDate(lastDate)}
              </SvgText>
            </>
          )}
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: "100%",
    height: CHART_HEIGHT,
  },
});
