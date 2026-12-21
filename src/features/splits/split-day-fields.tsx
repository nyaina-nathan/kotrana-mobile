import { useRef } from "react";
import { StyleSheet, View, type TextInputInstance } from "react-native";

import { TextField } from "@/components/text-field";
import {
  WEEKDAYS,
  formatWeekdayLabel,
} from "@/features/splits/days";
import {
  SPLIT_DAY_MAX_LENGTH,
  type SplitDayErrors,
} from "@/features/splits/validation";
import type { SplitDays, Weekday } from "@/lib/api";
import { space } from "@/theme/tokens";

type SplitDayFieldsProps = {
  values: SplitDays;
  errors?: SplitDayErrors;
  disabled?: boolean;
  onChange: (weekday: Weekday, value: string) => void;
};

export function SplitDayFields({
  values,
  errors,
  disabled = false,
  onChange,
}: SplitDayFieldsProps) {
  const inputs = useRef<Partial<Record<Weekday, TextInputInstance | null>>>({});

  const focusNext = (weekday: Weekday) => {
    const index = WEEKDAYS.indexOf(weekday);
    const next = WEEKDAYS[index + 1];
    if (next) {
      inputs.current[next]?.focus();
    } else {
      inputs.current[weekday]?.blur();
    }
  };

  return (
    <View style={styles.fields}>
      {WEEKDAYS.map((weekday) => (
        <TextField
          key={weekday}
          ref={(instance) => {
            inputs.current[weekday] = instance;
          }}
          label={formatWeekdayLabel(weekday)}
          placeholder="Rest or training focus"
          value={values[weekday]}
          onChangeText={(value) => onChange(weekday, value)}
          error={errors?.[weekday]}
          maxLength={SPLIT_DAY_MAX_LENGTH}
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType={weekday === "sunday" ? "done" : "next"}
          submitBehavior="submit"
          onSubmitEditing={() => focusNext(weekday)}
          editable={!disabled}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fields: {
    gap: space.xs,
  },
});
