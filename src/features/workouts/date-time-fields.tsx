import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import Feather from "@expo/vector-icons/Feather";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { DialogButton } from "@/components/app-dialog";
import { TextField } from "@/components/text-field";
import {
  formatDateInput,
  formatTimeInput,
  parseLocalDateTime,
} from "@/features/workouts/validation";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

type DateTimeFieldsProps = {
  title: string;
  dateValue: string;
  timeValue: string;
  dateError?: string;
  timeError?: string;
  disabled?: boolean;
  onDateChange: (value: string) => void;
  onTimeChange: (value: string) => void;
};

type ActivePicker = "date" | "time" | null;

function formatDisplayDate(date: Date): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(date);
  } catch {
    return formatDateInput(date);
  }
}

function formatDisplayTime(date: Date): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return formatTimeInput(date);
  }
}

type PickerFieldProps = {
  label: string;
  accessibilityLabel: string;
  value: string;
  icon: "calendar" | "clock";
  error?: string;
  disabled?: boolean;
  expanded?: boolean;
  onPress: () => void;
};

function PickerField({
  label,
  accessibilityLabel,
  value,
  icon,
  error,
  disabled = false,
  expanded = false,
  onPress,
}: PickerFieldProps) {
  const { palette } = useTheme();

  return (
    <View style={[styles.field, !disabled ? null : styles.disabled]}>
      <Text
        style={[styles.label, { color: palette.ink }]}
        maxFontSizeMultiplier={1.5}
      >
        {label}
      </Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${accessibilityLabel}, ${value}`}
        accessibilityHint="Opens the native picker"
        accessibilityState={{ disabled, expanded }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.pickerButton,
          Platform.OS === "web" ? styles.pointer : null,
          {
            borderBottomColor: error ? palette.danger : palette.rule,
            opacity: pressed ? 0.62 : 1,
          },
        ]}
      >
        <Text
          style={[styles.pickerValue, { color: palette.ink }]}
          maxFontSizeMultiplier={1.4}
          numberOfLines={1}
        >
          {value}
        </Text>
        <Feather name={icon} size={18} color={palette.inkMuted} />
      </Pressable>

      <View style={styles.supportRow}>
        {error ? (
          <>
            <Feather
              name="alert-circle"
              size={13}
              color={palette.danger}
              style={styles.supportIcon}
            />
            <Text
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              style={[styles.supportText, { color: palette.danger }]}
              maxFontSizeMultiplier={1.6}
            >
              {error}
            </Text>
          </>
        ) : null}
      </View>
    </View>
  );
}

export function DateTimeFields({
  title,
  dateValue,
  timeValue,
  dateError,
  timeError,
  disabled = false,
  onDateChange,
  onTimeChange,
}: DateTimeFieldsProps) {
  const { palette } = useTheme();
  const [activePicker, setActivePicker] = useState<ActivePicker>(null);

  if (Platform.OS === "web") {
    return (
      <View style={styles.group}>
        <Text
          style={[styles.title, { color: palette.ink }]}
          maxFontSizeMultiplier={1.4}
        >
          {title}
        </Text>
        <View style={styles.row}>
          <View style={styles.dayField}>
            <TextField
              label="Day"
              accessibilityLabel={`${title} day`}
              placeholder="YYYY-MM-DD"
              value={dateValue}
              error={dateError}
              onChangeText={onDateChange}
              maxLength={10}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="numbers-and-punctuation"
              editable={!disabled}
            />
          </View>
          <View style={styles.timeField}>
            <TextField
              label="Time"
              accessibilityLabel={`${title} time`}
              placeholder="HH:MM"
              value={timeValue}
              error={timeError}
              onChangeText={onTimeChange}
              maxLength={5}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="numbers-and-punctuation"
              editable={!disabled}
            />
          </View>
        </View>
      </View>
    );
  }

  const parsed = parseLocalDateTime(dateValue, timeValue);
  const pickerDate = parsed.date ?? new Date();

  const handleDatePicked = (date: Date) => {
    onDateChange(formatDateInput(date));
  };

  const handleTimePicked = (date: Date) => {
    onTimeChange(formatTimeInput(date));
  };

  const handleOpenPicker = (mode: "date" | "time") => {
    if (disabled) {
      return;
    }

    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: pickerDate,
        mode,
        is24Hour: true,
        onValueChange: (_event, selectedDate) => {
          if (!selectedDate) {
            return;
          }
          if (mode === "date") {
            handleDatePicked(selectedDate);
          } else {
            handleTimePicked(selectedDate);
          }
        },
      });
      return;
    }

    setActivePicker(mode);
  };

  const handlePickerValueChange = (_event: unknown, selectedDate: Date) => {
    if (activePicker === "date") {
      handleDatePicked(selectedDate);
    } else if (activePicker === "time") {
      handleTimePicked(selectedDate);
    }
  };

  return (
    <View style={styles.group}>
      <Text
        style={[styles.title, { color: palette.ink }]}
        maxFontSizeMultiplier={1.4}
      >
        {title}
      </Text>

      <View style={styles.row}>
        <View style={styles.dayField}>
          <PickerField
            label="Day"
            accessibilityLabel={`${title} day`}
            value={formatDisplayDate(pickerDate)}
            icon="calendar"
            error={dateError}
            disabled={disabled}
            expanded={activePicker === "date"}
            onPress={() => handleOpenPicker("date")}
          />
        </View>
        <View style={styles.timeField}>
          <PickerField
            label="Time"
            accessibilityLabel={`${title} time`}
            value={formatDisplayTime(pickerDate)}
            icon="clock"
            error={timeError}
            disabled={disabled}
            expanded={activePicker === "time"}
            onPress={() => handleOpenPicker("time")}
          />
        </View>
      </View>

      {Platform.OS === "ios" && activePicker ? (
        <View
          style={[
            styles.pickerPanel,
            {
              backgroundColor: palette.surface,
              borderColor: palette.ruleSoft,
            },
          ]}
        >
          <DateTimePicker
            value={pickerDate}
            mode={activePicker}
            display="spinner"
            themeVariant={palette.isDark ? "dark" : "light"}
            accentColor={palette.ink}
            disabled={disabled}
            onValueChange={handlePickerValueChange}
            style={styles.iosPicker}
          />
          <View style={styles.doneRow}>
            <DialogButton
              label="Done"
              variant="secondary"
              disabled={disabled}
              onPress={() => setActivePicker(null)}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: space.xs,
  },
  title: {
    fontFamily: fonts.displaySemi,
    fontSize: 17,
    letterSpacing: -0.1,
    lineHeight: 22,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space.md,
  },
  dayField: {
    flex: 1.25,
    minWidth: 0,
  },
  timeField: {
    flex: 1,
    minWidth: 0,
  },
  field: {
    width: "100%",
  },
  disabled: {
    opacity: 0.55,
  },
  label: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 1.2,
    lineHeight: 16,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  pickerButton: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
    borderBottomWidth: 2,
    paddingVertical: space.md,
  },
  pickerValue: {
    flexShrink: 1,
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 22,
  },
  supportRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    minHeight: 22,
    paddingTop: 6,
  },
  supportIcon: {
    marginTop: 3,
  },
  supportText: {
    flex: 1,
    fontFamily: fonts.bodyMedium,
    fontSize: 13.5,
    lineHeight: 19,
  },
  pickerPanel: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.sm,
    paddingTop: space.xs,
    paddingBottom: space.sm,
    gap: space.xs,
  },
  iosPicker: {
    alignSelf: "stretch",
  },
  doneRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  pointer: {
    cursor: "pointer",
  },
});
