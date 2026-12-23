import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import Feather from "@expo/vector-icons/Feather";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { DialogButton } from "@/components/app-dialog";
import {
  formatLocalDate,
  formatLongDate,
  parseDateOnly,
  todayLocalDate,
} from "@/features/body-weight/date";
import { WebDateField } from "@/features/workouts/web-date-field";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

type MeasuredOnFieldProps = {
  value: string;
  error?: string;
  disabled?: boolean;
  onChangeText: (value: string) => void;
};

export function MeasuredOnField({
  value,
  error,
  disabled = false,
  onChangeText,
}: MeasuredOnFieldProps) {
  const { palette } = useTheme();
  const [pickerOpen, setPickerOpen] = useState(false);

  const today = todayLocalDate();
  const parsed = parseDateOnly(value);
  const pickerDate =
    parsed ?? new Date(new Date().setHours(12, 0, 0, 0));
  const maximumDate = new Date();
  maximumDate.setHours(23, 59, 59, 999);

  const handlePicked = (date: Date) => {
    onChangeText(formatLocalDate(date));
  };

  const handleOpen = () => {
    if (disabled) {
      return;
    }
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: pickerDate,
        mode: "date",
        maximumDate,
        onValueChange: (_event, selectedDate) => {
          if (selectedDate) {
            handlePicked(selectedDate);
          }
        },
      });
      return;
    }
    setPickerOpen(true);
  };

  if (Platform.OS === "web") {
    return (
      <WebDateField
        label="Date (optional)"
        accessibilityLabel="Measurement date"
        value={value}
        max={today}
        error={error}
        onChangeText={onChangeText}
      />
    );
  }

  return (
    <View style={[styles.root, disabled ? styles.disabled : null]}>
      <Text
        style={[styles.label, { color: palette.ink }]}
        maxFontSizeMultiplier={1.5}
      >
        Date (optional)
      </Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Measurement date, ${parsed ? formatLongDate(value) : "Today"}`}
        accessibilityHint="Opens the date picker. Defaults to today."
        accessibilityState={{ disabled, expanded: pickerOpen }}
        disabled={disabled}
        onPress={handleOpen}
        style={({ pressed }) => [
          styles.pickerButton,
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
          {parsed ? formatLongDate(value) : "Today"}
        </Text>
        <Feather name="calendar" size={18} color={palette.inkMuted} />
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

      {Platform.OS === "ios" && pickerOpen ? (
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
            mode="date"
            display="spinner"
            maximumDate={maximumDate}
            themeVariant={palette.isDark ? "dark" : "light"}
            accentColor={palette.ink}
            disabled={disabled}
            onValueChange={(_event, selectedDate) => {
              if (selectedDate) {
                handlePicked(selectedDate);
              }
            }}
            style={styles.iosPicker}
          />
          <View style={styles.doneRow}>
            <DialogButton
              label="Done"
              variant="secondary"
              disabled={disabled}
              onPress={() => setPickerOpen(false)}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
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
});
