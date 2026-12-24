import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { TextField } from "@/components/text-field";
import type { WeightUnit } from "@/lib/api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

const WEIGHT_UNITS: WeightUnit[] = ["kg", "lbs"];

type WeightUnitToggleProps = {
  value: WeightUnit;
  onChange: (unit: WeightUnit) => void;
  disabled?: boolean;
};

export function WeightUnitToggle({
  value,
  onChange,
  disabled = false,
}: WeightUnitToggleProps) {
  const { palette } = useTheme();

  return (
    <View
      accessibilityRole="radiogroup"
      style={[
        styles.unitToggle,
        {
          backgroundColor: palette.surface,
          borderColor: palette.ruleSoft,
        },
      ]}
    >
      {WEIGHT_UNITS.map((unit) => {
        const selected = value === unit;
        return (
          <Pressable
            key={unit}
            accessibilityRole="radio"
            accessibilityLabel={unit === "kg" ? "Weight in kg" : "Weight in lbs"}
            accessibilityState={{ checked: selected, disabled }}
            aria-checked={selected}
            disabled={disabled}
            onPress={() => onChange(unit)}
            style={({ pressed }) => [
              styles.unitOption,
              Platform.OS === "web" ? styles.pointer : null,
              {
                backgroundColor: selected ? palette.ink : "transparent",
                opacity: disabled ? 0.42 : pressed ? 0.72 : 1,
              },
            ]}
          >
            <Text
              style={[
                styles.unitLabel,
                { color: selected ? palette.bg : palette.inkMuted },
              ]}
              maxFontSizeMultiplier={1.4}
            >
              {unit}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

type WeightInputProps = {
  unit: WeightUnit;
  onUnitChange: (unit: WeightUnit) => void;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  disabled?: boolean;
  label?: string;
  onSubmitEditing?: () => void;
};

export function WeightInput({
  unit,
  onUnitChange,
  value,
  onChangeText,
  error,
  disabled = false,
  label,
  onSubmitEditing,
}: WeightInputProps) {
  return (
    <View style={styles.weightRow}>
      <View style={styles.weightField}>
        <TextField
          label={label ?? `Weight (${unit})`}
          helper="Optional"
          placeholder={unit === "kg" ? "e.g. 20" : "e.g. 45"}
          value={value}
          error={error}
          onChangeText={onChangeText}
          maxLength={8}
          keyboardType="decimal-pad"
          returnKeyType="done"
          submitBehavior="submit"
          onSubmitEditing={onSubmitEditing}
          editable={!disabled}
        />
      </View>
      <WeightUnitToggle
        value={unit}
        onChange={onUnitChange}
        disabled={disabled}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  weightRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space.sm,
  },
  weightField: {
    flex: 1,
    minWidth: 0,
  },
  unitToggle: {
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: radius.pill,
    padding: 3,
    gap: 2,
    marginTop: 19,
  },
  unitOption: {
    minWidth: 42,
    minHeight: 40,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space.sm,
  },
  unitLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 0.8,
    lineHeight: 16,
    textTransform: "uppercase",
  },
  pointer: {
    cursor: "pointer",
  },
});
