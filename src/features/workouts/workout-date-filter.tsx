import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import Feather from "@expo/vector-icons/Feather";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { AppDialog, DialogButton } from "@/components/app-dialog";
import { Notice } from "@/components/notice";
import { WebDateField } from "@/features/workouts/web-date-field";
import {
  formatDateInput,
  parseDateInput,
} from "@/features/workouts/validation";
import {
  formatWorkoutDateRange,
  hasWorkoutDateRange,
  validateWorkoutDateRange,
  type WorkoutDateRange,
} from "@/features/workouts/workout-date-range";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

type DateBound = "from" | "to";

type WorkoutDateFilterProps = {
  range: WorkoutDateRange | null;
  onApply: (range: WorkoutDateRange | null) => void;
};

function formatDisplayDate(value: string): string {
  const parsed = parseDateInput(value).date;
  if (!parsed) {
    return "Any date";
  }
  try {
    return new Intl.DateTimeFormat(undefined, {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(parsed);
  } catch {
    return formatDateInput(parsed);
  }
}

type NativeDateFieldProps = {
  label: string;
  value: string;
  error?: string;
  expanded: boolean;
  onPress: () => void;
  onClear: () => void;
};

function NativeDateField({
  label,
  value,
  error,
  expanded,
  onPress,
  onClear,
}: NativeDateFieldProps) {
  const { palette } = useTheme();
  const hasValue = value.length > 0;

  return (
    <View style={styles.field}>
      <Text
        style={[styles.fieldLabel, { color: palette.ink }]}
        maxFontSizeMultiplier={1.5}
      >
        {label}
      </Text>

      <View
        style={[
          styles.nativeRow,
          { borderBottomColor: error ? palette.danger : palette.rule },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label} date, ${
            hasValue ? formatDisplayDate(value) : "any date"
          }`}
          accessibilityHint="Opens the native date picker"
          accessibilityState={{ expanded }}
          onPress={onPress}
          style={({ pressed }) => [
            styles.nativeButton,
            Platform.OS === "web" ? styles.pointer : null,
            { opacity: pressed ? 0.62 : 1 },
          ]}
        >
          <Text
            style={[
              styles.nativeValue,
              { color: hasValue ? palette.ink : palette.inkMuted },
            ]}
            maxFontSizeMultiplier={1.4}
            numberOfLines={1}
          >
            {hasValue ? formatDisplayDate(value) : "Any date"}
          </Text>
          <Feather name="calendar" size={18} color={palette.inkMuted} />
        </Pressable>

        {hasValue ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Clear ${label.toLowerCase()} date`}
            hitSlop={6}
            onPress={onClear}
            style={({ pressed }) => [
              styles.clearFieldButton,
              Platform.OS === "web" ? styles.pointer : null,
              { opacity: pressed ? 0.55 : 1 },
            ]}
          >
            <Feather name="x" size={16} color={palette.inkMuted} />
          </Pressable>
        ) : null}
      </View>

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

export function WorkoutDateFilter({
  range,
  onApply,
}: WorkoutDateFilterProps) {
  const { palette } = useTheme();
  const [open, setOpen] = useState(false);
  const [fromText, setFromText] = useState("");
  const [toText, setToText] = useState("");
  const [fromError, setFromError] = useState<string | undefined>(undefined);
  const [toError, setToError] = useState<string | undefined>(undefined);
  const [rangeError, setRangeError] = useState<string | undefined>(undefined);
  const [activeField, setActiveField] = useState<DateBound | null>(null);

  const active = hasWorkoutDateRange(range);
  const triggerLabel = active
    ? formatWorkoutDateRange(range)
    : "Date range";

  const handleOpen = () => {
    setFromText(range?.from ?? "");
    setToText(range?.to ?? "");
    setFromError(undefined);
    setToError(undefined);
    setRangeError(undefined);
    setActiveField(null);
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setActiveField(null);
  };

  const handleFieldChange = (field: DateBound, value: string) => {
    if (field === "from") {
      setFromText(value);
      if (fromError) {
        setFromError(undefined);
      }
    } else {
      setToText(value);
      if (toError) {
        setToError(undefined);
      }
    }
    if (rangeError) {
      setRangeError(undefined);
    }
  };

  const handleClearField = (field: DateBound) => {
    handleFieldChange(field, "");
    if (activeField === field) {
      setActiveField(null);
    }
  };

  const openDatePicker = (field: DateBound) => {
    const currentValue = field === "from" ? fromText : toText;
    const currentDate = parseDateInput(currentValue).date ?? new Date();

    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: currentDate,
        mode: "date",
        onValueChange: (_event, selectedDate) => {
          if (!selectedDate) {
            return;
          }
          handleFieldChange(field, formatDateInput(selectedDate));
        },
      });
      return;
    }

    setActiveField(field);
  };

  const handlePickerValueChange = (_event: unknown, selectedDate: Date) => {
    if (!activeField) {
      return;
    }
    handleFieldChange(activeField, formatDateInput(selectedDate));
  };

  const handleApply = () => {
    const result = validateWorkoutDateRange(fromText, toText);
    if (!result.range) {
      setFromError(result.errors.from);
      setToError(result.errors.to);
      setRangeError(result.errors.range);
      return;
    }
    onApply(result.range.from || result.range.to ? result.range : null);
    handleClose();
  };

  const handleClearAll = () => {
    onApply(null);
    handleClose();
  };

  const activeValue =
    activeField === "from" ? fromText : activeField === "to" ? toText : "";
  const pickerDate = parseDateInput(activeValue).date ?? new Date();

  return (
    <>
      <View style={styles.triggerRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            active
              ? `Filter workouts by date: ${triggerLabel}`
              : "Filter workouts by date"
          }
          accessibilityHint="Opens the date range filter"
          onPress={handleOpen}
          style={({ pressed }) => [
            styles.trigger,
            Platform.OS === "web" ? styles.pointer : null,
            {
              backgroundColor: active ? palette.surface : "transparent",
              borderColor: active ? palette.ink : palette.ruleSoft,
              opacity: pressed ? 0.68 : 1,
            },
          ]}
        >
          <Feather
            name="calendar"
            size={15}
            color={active ? palette.ink : palette.inkMuted}
          />
          <Text
            style={[styles.triggerLabel, { color: palette.ink }]}
            maxFontSizeMultiplier={1.4}
            numberOfLines={1}
          >
            {triggerLabel}
          </Text>
          <Feather
            name="chevron-down"
            size={16}
            color={palette.inkMuted}
          />
        </Pressable>

        {active ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear date range filter"
            onPress={() => onApply(null)}
            style={({ pressed }) => [
              styles.clearFilterButton,
              Platform.OS === "web" ? styles.pointer : null,
              {
                backgroundColor: palette.surface,
                borderColor: palette.ruleSoft,
                opacity: pressed ? 0.62 : 1,
              },
            ]}
          >
            <Feather name="x" size={17} color={palette.inkMuted} />
          </Pressable>
        ) : null}
      </View>

      <AppDialog
        visible={open}
        eyebrow="Workout history"
        title="Filter by date"
        onRequestClose={handleClose}
      >
        {rangeError ? <Notice tone="error" message={rangeError} /> : null}

        {Platform.OS === "web" ? (
          <View style={styles.fields}>
            <WebDateField
              label="From"
              accessibilityLabel="From date"
              value={fromText}
              error={fromError}
              onChangeText={(value) => handleFieldChange("from", value)}
            />
            <WebDateField
              label="To"
              accessibilityLabel="To date"
              value={toText}
              error={toError}
              onChangeText={(value) => handleFieldChange("to", value)}
            />
          </View>
        ) : (
          <View style={styles.fields}>
            <NativeDateField
              label="From"
              value={fromText}
              error={fromError}
              expanded={activeField === "from"}
              onPress={() => openDatePicker("from")}
              onClear={() => handleClearField("from")}
            />
            <NativeDateField
              label="To"
              value={toText}
              error={toError}
              expanded={activeField === "to"}
              onPress={() => openDatePicker("to")}
              onClear={() => handleClearField("to")}
            />
          </View>
        )}

        {Platform.OS === "ios" && activeField ? (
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
              themeVariant={palette.isDark ? "dark" : "light"}
              accentColor={palette.ink}
              onValueChange={handlePickerValueChange}
              style={styles.iosPicker}
            />
            <View style={styles.doneRow}>
              <DialogButton
                label="Done"
                variant="secondary"
                onPress={() => setActiveField(null)}
              />
            </View>
          </View>
        ) : null}

        <View style={styles.actions}>
          <DialogButton
            label="Clear"
            variant="secondary"
            onPress={handleClearAll}
          />
          <DialogButton label="Apply" onPress={handleApply} />
        </View>
      </AppDialog>
    </>
  );
}

const styles = StyleSheet.create({
  triggerRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: space.sm,
  },
  trigger: {
    minHeight: 44,
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    borderWidth: 1.5,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
  },
  triggerLabel: {
    flexShrink: 1,
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 19,
  },
  clearFilterButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  fields: {
    gap: space.lg,
  },
  field: {
    width: "100%",
  },
  fieldLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 1.2,
    lineHeight: 16,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  nativeRow: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 2,
    minHeight: 48,
  },
  nativeButton: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
    paddingVertical: space.md,
  },
  nativeValue: {
    flexShrink: 1,
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 22,
  },
  clearFieldButton: {
    width: 40,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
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
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
  pointer: {
    cursor: "pointer",
  },
});
