import Feather from "@expo/vector-icons/Feather";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { AppDialog, DialogButton } from "@/components/app-dialog";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";
import { titleCase } from "./options";

type LibraryFilterDialogProps = {
  visible: boolean;
  title: string;
  options: readonly string[];
  selected: string[];
  onToggle: (option: string) => void;
  onClear: () => void;
  onClose: () => void;
};

export function LibraryFilterDialog({
  visible,
  title,
  options,
  selected,
  onToggle,
  onClear,
  onClose,
}: LibraryFilterDialogProps) {
  const { palette } = useTheme();

  return (
    <AppDialog
      visible={visible}
      eyebrow="Filter library"
      title={title}
      onRequestClose={onClose}
    >
      <View style={styles.list}>
        {options.map((option) => {
          const active = selected.includes(option);
          return (
            <Pressable
              key={option}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: active }}
              accessibilityLabel={titleCase(option)}
              onPress={() => onToggle(option)}
              style={({ pressed }) => [
                styles.option,
                Platform.OS === "web" ? styles.pointer : null,
                {
                  backgroundColor: active ? palette.ink : palette.surface,
                  borderColor: active ? palette.ink : palette.ruleSoft,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.optionLabel,
                  { color: active ? palette.bg : palette.ink },
                ]}
                maxFontSizeMultiplier={1.5}
              >
                {titleCase(option)}
              </Text>
              {active ? (
                <Feather name="check" size={16} color={palette.bg} />
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.footer}>
        <DialogButton
          label="Clear"
          variant="secondary"
          disabled={selected.length === 0}
          onPress={onClear}
        />
        <DialogButton label="Done" onPress={onClose} />
      </View>
    </AppDialog>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: space.sm,
  },
  option: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.md,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  optionLabel: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 19,
  },
  footer: {
    flexDirection: "row",
    gap: space.sm,
  },
  pointer: {
    cursor: "pointer",
  },
});
