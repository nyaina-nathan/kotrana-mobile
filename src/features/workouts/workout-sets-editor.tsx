import Feather from "@expo/vector-icons/Feather";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { DialogButton } from "@/components/app-dialog";
import { Notice } from "@/components/notice";
import { TextField } from "@/components/text-field";
import { useWeightUnit } from "@/features/preferences/weight-unit-provider";
import { formatTrackingValue } from "@/features/workouts/format";
import type {
  ExerciseMeta,
  ExerciseSetGroup,
  SetValues,
} from "@/features/workouts/types";
import {
  describeWorkoutActionError,
  validateTrackingValue,
} from "@/features/workouts/validation";
import {
  formatSetWeight,
  formatWeightValue,
  validateWeightInput,
} from "@/features/workouts/weight";
import type { WeightUnit, WorkoutSet } from "@/lib/api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

type WorkoutSetsEditorProps = {
  groups: ExerciseSetGroup[];
  onAddSet: (exercise: ExerciseMeta, values: SetValues) => Promise<void>;
  onUpdateSet: (
    exercise: ExerciseMeta,
    set: WorkoutSet,
    values: SetValues,
  ) => Promise<void>;
  onDeleteSet: (exercise: ExerciseMeta, set: WorkoutSet) => Promise<void>;
  onRemoveExercise?: (exercise: ExerciseMeta, sets: WorkoutSet[]) => void;
  disabled?: boolean;
  emptyMessage?: string;
};

type ExerciseSetsCardProps = {
  group: ExerciseSetGroup;
  onAddSet: WorkoutSetsEditorProps["onAddSet"];
  onUpdateSet: WorkoutSetsEditorProps["onUpdateSet"];
  onDeleteSet: WorkoutSetsEditorProps["onDeleteSet"];
  onRemoveExercise?: WorkoutSetsEditorProps["onRemoveExercise"];
  disabled: boolean;
};

const WEIGHT_UNITS: WeightUnit[] = ["kg", "lbs"];

function setValue(set: WorkoutSet, trackingType: "reps" | "duration"): number {
  return (
    (trackingType === "duration" ? set.durationSeconds : set.reps) ?? 0
  );
}

function WeightUnitToggle({
  value,
  onChange,
  disabled,
}: {
  value: WeightUnit;
  onChange: (unit: WeightUnit) => void;
  disabled: boolean;
}) {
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

function ExerciseSetsCard({
  group,
  onAddSet,
  onUpdateSet,
  onDeleteSet,
  onRemoveExercise,
  disabled,
}: ExerciseSetsCardProps) {
  const { palette } = useTheme();
  const { weightUnit: defaultWeightUnit } = useWeightUnit();
  const { exercise, sets, caption } = group;
  const [addValue, setAddValue] = useState("");
  const [addWeight, setAddWeight] = useState("");
  const [addUnitOverride, setAddUnitOverride] = useState<WeightUnit | null>(
    null,
  );
  const addUnit = addUnitOverride ?? defaultWeightUnit;
  const [addError, setAddError] = useState<string | undefined>(undefined);
  const [addWeightError, setAddWeightError] = useState<string | undefined>(
    undefined,
  );
  const [editingSetId, setEditingSetId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [editWeight, setEditWeight] = useState("");
  const [editUnit, setEditUnit] = useState<WeightUnit>(defaultWeightUnit);
  const [editError, setEditError] = useState<string | undefined>(undefined);
  const [editWeightError, setEditWeightError] = useState<string | undefined>(
    undefined,
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const total = sets.reduce(
    (sum, setItem) => sum + setValue(setItem, exercise.trackingType),
    0,
  );
  const summary =
    caption ??
    `${sets.length} set${sets.length === 1 ? "" : "s"} · ${formatTrackingValue(
      exercise.trackingType,
      total,
    )} total`;
  const controlsDisabled = disabled || busy !== null;
  const unitLabel =
    exercise.trackingType === "duration" ? "Duration (seconds)" : "Reps";

  const handleAdd = async () => {
    if (controlsDisabled) {
      return;
    }
    const parsedValue = validateTrackingValue(addValue, exercise.trackingType);
    const parsedWeight = validateWeightInput(addWeight, addUnit);
    setAddError(parsedValue.error);
    setAddWeightError(parsedWeight.error);
    if (parsedValue.value === null || parsedWeight.error !== undefined) {
      return;
    }
    setBusy("add");
    setActionError(null);
    try {
      await onAddSet(exercise, {
        value: parsedValue.value,
        weightKg: parsedWeight.kg,
        weightUnit: addUnit,
      });
      if (mounted.current) {
        setAddValue("");
        setAddWeight("");
        setAddError(undefined);
        setAddWeightError(undefined);
      }
    } catch (error) {
      if (mounted.current) {
        setActionError(
          describeWorkoutActionError(
            error,
            "Couldn't add the set. Try again.",
          ),
        );
      }
    } finally {
      if (mounted.current) {
        setBusy(null);
      }
    }
  };

  const startEdit = (setItem: WorkoutSet) => {
    if (controlsDisabled) {
      return;
    }
    setActionError(null);
    const unit =
      setItem.weightKg === null ? defaultWeightUnit : setItem.weightUnit;
    setEditingSetId(setItem.id);
    setEditValue(String(setValue(setItem, exercise.trackingType)));
    setEditWeight(
      setItem.weightKg === null
        ? ""
        : formatWeightValue(setItem.weightKg, unit),
    );
    setEditUnit(unit);
    setEditError(undefined);
    setEditWeightError(undefined);
  };

  const cancelEdit = () => {
    if (busy !== null) {
      return;
    }
    setEditingSetId(null);
    setEditValue("");
    setEditWeight("");
    setEditError(undefined);
    setEditWeightError(undefined);
  };

  const handleSaveEdit = async (setItem: WorkoutSet) => {
    if (controlsDisabled) {
      return;
    }
    const parsedValue = validateTrackingValue(editValue, exercise.trackingType);
    const parsedWeight = validateWeightInput(editWeight, editUnit);
    setEditError(parsedValue.error);
    setEditWeightError(parsedWeight.error);
    if (parsedValue.value === null || parsedWeight.error !== undefined) {
      return;
    }
    setBusy(`edit-${setItem.id}`);
    setActionError(null);
    try {
      await onUpdateSet(exercise, setItem, {
        value: parsedValue.value,
        weightKg: parsedWeight.kg,
        weightUnit: editUnit,
      });
      if (mounted.current) {
        setEditingSetId(null);
        setEditValue("");
        setEditWeight("");
        setEditError(undefined);
        setEditWeightError(undefined);
      }
    } catch (error) {
      if (mounted.current) {
        setEditError(
          describeWorkoutActionError(
            error,
            "Couldn't update the set. Try again.",
          ),
        );
      }
    } finally {
      if (mounted.current) {
        setBusy(null);
      }
    }
  };

  const handleDelete = async (setItem: WorkoutSet) => {
    if (controlsDisabled) {
      return;
    }
    setBusy(`delete-${setItem.id}`);
    setActionError(null);
    try {
      await onDeleteSet(exercise, setItem);
      if (mounted.current && editingSetId === setItem.id) {
        setEditingSetId(null);
        setEditValue("");
        setEditWeight("");
        setEditError(undefined);
        setEditWeightError(undefined);
      }
    } catch (error) {
      if (mounted.current) {
        setActionError(
          describeWorkoutActionError(
            error,
            "Couldn't delete the set. Try again.",
          ),
        );
      }
    } finally {
      if (mounted.current) {
        setBusy(null);
      }
    }
  };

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
      <View style={styles.cardHeader}>
        <View style={styles.cardTitleWrap}>
          <Text
            style={[styles.exerciseName, { color: palette.ink }]}
            maxFontSizeMultiplier={1.4}
          >
            {exercise.name}
          </Text>
          <Text
            style={[styles.exerciseMeta, { color: palette.inkMuted }]}
            maxFontSizeMultiplier={1.5}
          >
            {summary}
          </Text>
        </View>

        <View style={styles.headerActions}>
          <View
            style={[
              styles.tagPill,
              {
                backgroundColor: palette.surface,
                borderColor: palette.ruleSoft,
              },
            ]}
          >
            <Text
              style={[styles.tagLabel, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.4}
            >
              {exercise.trackingType === "duration" ? "Duration" : "Reps"}
            </Text>
          </View>

          {onRemoveExercise ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove ${exercise.name} from workout`}
              accessibilityState={{ disabled: controlsDisabled }}
              disabled={controlsDisabled}
              onPress={() => onRemoveExercise(exercise, sets)}
              hitSlop={2}
              style={({ pressed }) => [
                styles.iconButton,
                Platform.OS === "web" ? styles.pointer : null,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.ruleSoft,
                  opacity: controlsDisabled ? 0.4 : pressed ? 0.62 : 1,
                },
              ]}
            >
              <Feather name="x" size={16} color={palette.inkMuted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {sets.length > 0 ? (
        <View
          style={[
            styles.setList,
            { borderTopColor: palette.ruleSoft },
          ]}
        >
          {sets.map((setItem, index) => {
            const editing = editingSetId === setItem.id;
            const deleting = busy === `delete-${setItem.id}`;
            const weightText =
              setItem.weightKg === null
                ? ""
                : ` · ${formatSetWeight(setItem.weightKg, setItem.weightUnit)}`;
            return (
              <View
                key={setItem.id}
                style={[
                  styles.setRow,
                  {
                    borderColor: palette.ruleSoft,
                    backgroundColor: editing
                      ? palette.surface
                      : "transparent",
                  },
                ]}
              >
                {editing ? (
                  <View style={styles.editBlock}>
                    <TextField
                      label={`${unitLabel} · set ${index + 1}`}
                      value={editValue}
                      error={editError}
                      onChangeText={(text) => {
                        setEditValue(text);
                        if (editError) {
                          setEditError(undefined);
                        }
                      }}
                      maxLength={7}
                      keyboardType="number-pad"
                      returnKeyType="done"
                      submitBehavior="submit"
                      onSubmitEditing={() => void handleSaveEdit(setItem)}
                      editable={!disabled && busy === null}
                    />
                    <View style={styles.weightRow}>
                      <View style={styles.weightField}>
                        <TextField
                          label={`Weight (${editUnit})`}
                          helper="Optional"
                          placeholder={editUnit === "kg" ? "e.g. 20" : "e.g. 45"}
                          value={editWeight}
                          error={editWeightError}
                          onChangeText={(text) => {
                            setEditWeight(text);
                            if (editWeightError) {
                              setEditWeightError(undefined);
                            }
                          }}
                          maxLength={8}
                          keyboardType="decimal-pad"
                          returnKeyType="done"
                          submitBehavior="submit"
                          onSubmitEditing={() => void handleSaveEdit(setItem)}
                          editable={!disabled && busy === null}
                        />
                      </View>
                      <WeightUnitToggle
                        value={editUnit}
                        onChange={(unit) => {
                          setEditUnit(unit);
                          if (editWeightError) {
                            setEditWeightError(undefined);
                          }
                        }}
                        disabled={disabled || busy !== null}
                      />
                    </View>
                    <View style={styles.editActions}>
                      <DialogButton
                        label="Cancel"
                        variant="secondary"
                        disabled={busy !== null}
                        onPress={cancelEdit}
                      />
                      <DialogButton
                        label="Save"
                        loadingLabel="Saving…"
                        loading={busy === `edit-${setItem.id}`}
                        disabled={disabled}
                        onPress={() => void handleSaveEdit(setItem)}
                      />
                    </View>
                  </View>
                ) : (
                  <>
                    <Text
                      style={[styles.setMeta, { color: palette.ink }]}
                      maxFontSizeMultiplier={1.5}
                    >
                      {`Set ${index + 1} · ${formatTrackingValue(
                        exercise.trackingType,
                        setValue(setItem, exercise.trackingType),
                      )}${weightText}`}
                    </Text>
                    <View style={styles.setActions}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Edit set ${index + 1} of ${exercise.name}`}
                        accessibilityState={{ disabled: controlsDisabled }}
                        disabled={controlsDisabled}
                        onPress={() => startEdit(setItem)}
                        hitSlop={2}
                        style={({ pressed }) => [
                          styles.iconButton,
                          Platform.OS === "web" ? styles.pointer : null,
                          {
                            backgroundColor: palette.surface,
                            borderColor: palette.ruleSoft,
                            opacity: controlsDisabled
                              ? 0.42
                              : pressed
                                ? 0.62
                                : 1,
                          },
                        ]}
                      >
                        <Feather
                          name="edit-2"
                          size={15}
                          color={palette.inkMuted}
                        />
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Delete set ${index + 1} of ${exercise.name}`}
                        accessibilityState={{ disabled: controlsDisabled }}
                        disabled={controlsDisabled}
                        onPress={() => void handleDelete(setItem)}
                        hitSlop={2}
                        style={({ pressed }) => [
                          styles.iconButton,
                          Platform.OS === "web" ? styles.pointer : null,
                          {
                            backgroundColor: palette.surface,
                            borderColor: palette.ruleSoft,
                            opacity: controlsDisabled
                              ? 0.42
                              : pressed
                                ? 0.62
                                : 1,
                          },
                        ]}
                      >
                        {deleting ? (
                          <ActivityIndicator
                            size="small"
                            color={palette.inkMuted}
                          />
                        ) : (
                          <Feather
                            name="trash-2"
                            size={15}
                            color={palette.inkMuted}
                          />
                        )}
                      </Pressable>
                    </View>
                  </>
                )}
              </View>
            );
          })}
        </View>
      ) : (
        <Text
          style={[styles.noSets, { color: palette.inkMuted }]}
          maxFontSizeMultiplier={1.5}
        >
          No sets logged yet.
        </Text>
      )}

      <View style={styles.addBlock}>
        <TextField
          label={unitLabel}
          placeholder={
            exercise.trackingType === "duration" ? "e.g. 45" : "e.g. 10"
          }
          value={addValue}
          error={addError}
          onChangeText={(text) => {
            setAddValue(text);
            if (addError) {
              setAddError(undefined);
            }
          }}
          maxLength={7}
          keyboardType="number-pad"
          returnKeyType="done"
          submitBehavior="submit"
          onSubmitEditing={() => void handleAdd()}
          editable={!disabled && busy === null}
        />
        <View style={styles.weightRow}>
          <View style={styles.weightField}>
            <TextField
              label={`Weight (${addUnit})`}
              helper="Optional"
              placeholder={addUnit === "kg" ? "e.g. 20" : "e.g. 45"}
              value={addWeight}
              error={addWeightError}
              onChangeText={(text) => {
                setAddWeight(text);
                if (addWeightError) {
                  setAddWeightError(undefined);
                }
              }}
              maxLength={8}
              keyboardType="decimal-pad"
              returnKeyType="done"
              submitBehavior="submit"
              onSubmitEditing={() => void handleAdd()}
              editable={!disabled && busy === null}
            />
          </View>
          <WeightUnitToggle
            value={addUnit}
            onChange={(unit) => {
              setAddUnitOverride(unit);
              if (addWeightError) {
                setAddWeightError(undefined);
              }
            }}
            disabled={disabled || busy !== null}
          />
        </View>
        <View style={styles.addRow}>
          <DialogButton
            label="Add set"
            variant="secondary"
            loadingLabel="Adding…"
            loading={busy === "add"}
            disabled={disabled || (busy !== null && busy !== "add")}
            onPress={() => void handleAdd()}
          />
        </View>
      </View>

      {actionError ? <Notice tone="error" message={actionError} /> : null}
    </View>
  );
}

export function WorkoutSetsEditor({
  groups,
  onAddSet,
  onUpdateSet,
  onDeleteSet,
  onRemoveExercise,
  disabled = false,
  emptyMessage = "No sets logged yet.",
}: WorkoutSetsEditorProps) {
  const { palette } = useTheme();

  if (groups.length === 0) {
    return (
      <View style={styles.emptyState}>
        <Feather name="inbox" size={22} color={palette.inkMuted} />
        <Text
          style={[styles.emptyText, { color: palette.inkMuted }]}
          maxFontSizeMultiplier={1.5}
        >
          {emptyMessage}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.list}>
      {groups.map((group) => (
        <ExerciseSetsCard
          key={group.exercise.id}
          group={group}
          onAddSet={onAddSet}
          onUpdateSet={onUpdateSet}
          onDeleteSet={onDeleteSet}
          onRemoveExercise={onRemoveExercise}
          disabled={disabled}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: space.md,
  },
  card: {
    gap: space.md,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: space.lg,
    shadowOpacity: 0.07,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space.sm,
  },
  cardTitleWrap: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  exerciseName: {
    fontFamily: fonts.displaySemi,
    fontSize: 20,
    letterSpacing: -0.2,
    lineHeight: 25,
  },
  exerciseMeta: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    lineHeight: 18,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
  },
  tagPill: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  tagLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 9,
    letterSpacing: 1,
    lineHeight: 13,
    textTransform: "uppercase",
  },
  setList: {
    borderTopWidth: 1,
  },
  setRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
    borderBottomWidth: 1,
    paddingVertical: space.xs,
  },
  setMeta: {
    flex: 1,
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 20,
  },
  setActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  editBlock: {
    flex: 1,
    gap: space.sm,
    paddingVertical: space.xs,
  },
  editActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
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
  noSets: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    lineHeight: 18,
  },
  addBlock: {
    gap: space.sm,
  },
  addRow: {
    flexDirection: "row",
  },
  emptyState: {
    minHeight: 120,
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    paddingHorizontal: space.xl,
    paddingVertical: space.xl,
  },
  emptyText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  pointer: {
    cursor: "pointer",
  },
});
