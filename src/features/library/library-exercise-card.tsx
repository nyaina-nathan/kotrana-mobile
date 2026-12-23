import Feather from "@expo/vector-icons/Feather";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from "react-native";

import type { LibraryExerciseSummary } from "@/lib/library-api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";
import { ExerciseImage } from "./exercise-image";
import { equipmentLabel, muscleLabel } from "./options";

type LibraryExerciseCardProps = {
  exercise: LibraryExerciseSummary;
  added: boolean;
  adding: boolean;
  onOpen: (exercise: LibraryExerciseSummary) => void;
  onAdd: (exercise: LibraryExerciseSummary) => void;
};

export function LibraryExerciseCard({
  exercise,
  added,
  adding,
  onOpen,
  onAdd,
}: LibraryExerciseCardProps) {
  const { palette } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.card,
          borderColor: palette.cardBorder,
          shadowColor: palette.shadow,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${exercise.name}`}
        accessibilityHint="Shows instructions and details"
        onPress={() => onOpen(exercise)}
        style={({ pressed }) => [
          styles.main,
          Platform.OS === "web" ? styles.pointer : null,
          { opacity: pressed ? 0.72 : 1 },
        ]}
      >
        <ExerciseImage
          uri={exercise.imageUrl}
          accessibilityLabel={`${exercise.name} demonstration`}
          style={styles.thumbnail}
        />
        <View style={styles.text}>
          <Text
            style={[styles.name, { color: palette.ink }]}
            maxFontSizeMultiplier={1.4}
            numberOfLines={2}
          >
            {exercise.name}
          </Text>
          <Text
            style={[styles.meta, { color: palette.inkMuted }]}
            maxFontSizeMultiplier={1.5}
            numberOfLines={2}
          >
            {muscleLabel(exercise.primaryMuscles)} ·{" "}
            {equipmentLabel(exercise.equipment)}
          </Text>
        </View>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          added ? `${exercise.name} is in My exercises` : `Add ${exercise.name} to My exercises`
        }
        accessibilityState={{ disabled: added || adding, busy: adding }}
        disabled={added || adding}
        onPress={() => onAdd(exercise)}
        style={({ pressed }) => [
          styles.addButton,
          Platform.OS === "web" ? styles.pointer : null,
          {
            backgroundColor: added ? palette.surface : palette.ink,
            borderColor: added ? palette.ruleSoft : palette.ink,
            opacity: adding ? 0.6 : pressed ? 0.74 : 1,
          },
        ]}
      >
        {adding ? (
          <ActivityIndicator size="small" color={palette.bg} />
        ) : (
          <Feather
            name={added ? "check" : "plus"}
            size={16}
            color={added ? palette.inkMuted : palette.bg}
          />
        )}
        <Text
          style={[
            styles.addLabel,
            { color: added ? palette.inkMuted : palette.bg },
          ]}
          maxFontSizeMultiplier={1.4}
        >
          {added ? "Added" : "Add"}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: space.sm,
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  main: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },
  thumbnail: {
    width: 76,
    height: 76,
    borderRadius: radius.md,
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: space.xs,
  },
  name: {
    fontFamily: fonts.displaySemi,
    fontSize: 17,
    letterSpacing: -0.25,
    lineHeight: 22,
  },
  meta: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12.5,
    lineHeight: 17,
  },
  addButton: {
    minWidth: 72,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    borderWidth: 1.5,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
  },
  addLabel: {
    fontFamily: fonts.displaySemi,
    fontSize: 13,
    lineHeight: 17,
  },
  pointer: {
    cursor: "pointer",
  },
});
