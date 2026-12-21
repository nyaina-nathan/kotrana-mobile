import Feather from "@expo/vector-icons/Feather";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import type { Exercise } from "@/lib/api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

type ExerciseCardProps = {
  exercise: Exercise;
  onEdit: (exercise: Exercise) => void;
  onDelete: (exercise: Exercise) => void;
};

type CardActionProps = {
  icon: "edit-2" | "trash-2";
  label: string;
  tint: string;
  onPress: () => void;
};

function CardAction({ icon, label, tint, onPress }: CardActionProps) {
  const { palette } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [
        styles.action,
        Platform.OS === "web" ? styles.pointer : null,
        {
          backgroundColor: palette.surface,
          borderColor: palette.ruleSoft,
          opacity: pressed ? 0.58 : 1,
        },
      ]}
    >
      <Feather name={icon} size={17} color={tint} />
    </Pressable>
  );
}

export function ExerciseCard({
  exercise,
  onEdit,
  onDelete,
}: ExerciseCardProps) {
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
      <View
        accessible={false}
        style={[
          styles.thumbnail,
          {
            backgroundColor: palette.surface,
            borderColor: palette.ruleSoft,
          },
        ]}
      >
        <MaterialCommunityIcons
          name="dumbbell"
          size={28}
          color={palette.inkSubtle}
        />
      </View>

      <Text
        style={[styles.name, { color: palette.ink }]}
        maxFontSizeMultiplier={1.4}
        numberOfLines={2}
      >
        {exercise.name}
      </Text>

      {exercise.isCustom ? (
        <View style={styles.actions}>
          <CardAction
            icon="edit-2"
            label={`Rename ${exercise.name}`}
            tint={palette.inkMuted}
            onPress={() => onEdit(exercise)}
          />
          <CardAction
            icon="trash-2"
            label={`Delete ${exercise.name}`}
            tint={palette.danger}
            onPress={() => onDelete(exercise)}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    minHeight: 100,
    padding: space.md,
    paddingLeft: space.md,
    borderWidth: 1,
    borderRadius: radius.lg,
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  thumbnail: {
    width: 76,
    height: 76,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.displaySemi,
    fontSize: 19,
    letterSpacing: -0.3,
    lineHeight: 24,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
  },
  action: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  pointer: {
    cursor: "pointer",
  },
});
