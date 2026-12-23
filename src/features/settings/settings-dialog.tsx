import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { AppDialog, DialogButton } from "@/components/app-dialog";
import { useWeightUnit } from "@/features/preferences/weight-unit-provider";
import type { WeightUnit } from "@/lib/api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

const UNIT_OPTIONS: { value: WeightUnit; label: string }[] = [
  { value: "kg", label: "kg" },
  { value: "lbs", label: "lbs" },
];

type SettingsDialogProps = {
  visible: boolean;
  onClose: () => void;
};

export function SettingsDialog({ visible, onClose }: SettingsDialogProps) {
  const { palette } = useTheme();
  const { weightUnit, setWeightUnit } = useWeightUnit();

  return (
    <AppDialog
      visible={visible}
      eyebrow="Preferences"
      title="Settings"
      onRequestClose={onClose}
    >
      <View style={styles.fields}>
        <View style={styles.fieldGroup}>
          <Text
            style={[styles.label, { color: palette.ink }]}
            maxFontSizeMultiplier={1.5}
          >
            Weight unit
          </Text>
          <View
            accessibilityRole="radiogroup"
            style={[
              styles.segment,
              {
                backgroundColor: palette.surface,
                borderColor: palette.ruleSoft,
              },
            ]}
          >
            {UNIT_OPTIONS.map((option) => {
              const selected = weightUnit === option.value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="radio"
                  accessibilityLabel={
                    option.value === "kg"
                      ? "Kilograms"
                      : "Pounds"
                  }
                  accessibilityState={{ checked: selected }}
                  aria-checked={selected}
                  onPress={() => setWeightUnit(option.value)}
                  style={({ pressed }) => [
                    styles.segmentOption,
                    Platform.OS === "web" ? styles.pointer : null,
                    {
                      backgroundColor: selected ? palette.ink : "transparent",
                      opacity: pressed ? 0.72 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentLabel,
                      { color: selected ? palette.bg : palette.inkMuted },
                    ]}
                    maxFontSizeMultiplier={1.4}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text
            style={[styles.helper, { color: palette.inkMuted }]}
            maxFontSizeMultiplier={1.5}
          >
            Default unit for new sets. You can still switch kg or lbs on any
            set.
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        <DialogButton label="Done" onPress={onClose} />
      </View>
    </AppDialog>
  );
}

const styles = StyleSheet.create({
  fields: {
    gap: space.lg,
  },
  fieldGroup: {
    gap: space.sm,
  },
  label: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 1.2,
    lineHeight: 16,
    textTransform: "uppercase",
  },
  segment: {
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: radius.pill,
    padding: 4,
    gap: space.xs,
  },
  segmentOption: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space.md,
  },
  segmentLabel: {
    fontFamily: fonts.displaySemi,
    fontSize: 15,
    letterSpacing: 0.1,
    lineHeight: 20,
  },
  helper: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13.5,
    lineHeight: 19,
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
