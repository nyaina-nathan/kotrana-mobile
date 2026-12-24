import Feather from "@expo/vector-icons/Feather";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { AppDialog, DialogButton } from "@/components/app-dialog";
import { Notice } from "@/components/notice";
import { TextField } from "@/components/text-field";
import { useWeightUnit } from "@/features/preferences/weight-unit-provider";
import { DateTimeFields } from "@/features/workouts/date-time-fields";
import {
  describeExerciseLoadError,
  describeLogWorkoutError,
  formatDateInput,
  formatTimeInput,
  validateDateTimeRange,
  validateTrackingValue,
  type DateTimeRangeErrors,
} from "@/features/workouts/validation";
import {
  formatSetWeight,
  validateWeightInput,
} from "@/features/workouts/weight";
import { WeightInput } from "@/features/workouts/weight-input";
import { dataStore } from "@/lib/data/store";
import type { Exercise, WeightUnit } from "@/lib/api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

type Step = "time" | "exercises" | "review";

type TimeFields = {
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
};

type DraftSet = {
  key: string;
  value: number;
  weightKg: number | null;
  weightUnit: WeightUnit;
};

type DraftExercise = {
  exercise: Exercise;
  sets: DraftSet[];
};

type ExerciseResource = {
  data: Exercise[] | null;
  loading: boolean;
  error: string | null;
};

type LogWorkoutModalProps = {
  onClose: () => void;
  onLogged: () => void;
};

function getNowDefaults(): TimeFields {
  const now = new Date();
  const start = new Date(now.getTime() - 60 * 60 * 1000);
  return {
    startDate: formatDateInput(start),
    startTime: formatTimeInput(start),
    endDate: formatDateInput(now),
    endTime: formatTimeInput(now),
  };
}

function formatWhen(date: Date): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

function formatSetValue(
  exercise: Exercise,
  value: number,
  weightKg: number | null,
  weightUnit: WeightUnit,
): string {
  const base =
    exercise.trackingType === "duration"
      ? `${value} sec`
      : `${value} ${value === 1 ? "rep" : "reps"}`;
  return weightKg === null
    ? base
    : `${base} · ${formatSetWeight(weightKg, weightUnit)}`;
}

function appendSet(
  draft: DraftExercise[],
  exercise: Exercise,
  set: DraftSet,
): DraftExercise[] {
  const existing = draft.find((item) => item.exercise.id === exercise.id);
  if (!existing) {
    return [...draft, { exercise, sets: [set] }];
  }
  return draft.map((item) =>
    item.exercise.id === exercise.id
      ? { ...item, sets: [...item.sets, set] }
      : item,
  );
}

export function LogWorkoutModal({
  onClose,
  onLogged,
}: LogWorkoutModalProps) {
  const { palette } = useTheme();
  const { weightUnit: defaultWeightUnit } = useWeightUnit();

  const [step, setStep] = useState<Step>("time");
  const [timeFields, setTimeFields] = useState<TimeFields>(getNowDefaults);
  const [timeErrors, setTimeErrors] = useState<DateTimeRangeErrors>({});
  const [range, setRange] = useState<{ start: Date; end: Date } | null>(null);

  const [exerciseResource, setExerciseResource] = useState<ExerciseResource>({
    data: null,
    loading: false,
    error: null,
  });
  const [search, setSearch] = useState("");
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(
    null,
  );
  const [entryValue, setEntryValue] = useState("");
  const [entryError, setEntryError] = useState<string | undefined>(undefined);
  const [entryWeight, setEntryWeight] = useState("");
  const [entryWeightError, setEntryWeightError] = useState<
    string | undefined
  >(undefined);
  const [entryUnitOverride, setEntryUnitOverride] = useState<WeightUnit | null>(
    null,
  );
  const entryUnit = entryUnitOverride ?? defaultWeightUnit;
  const [draft, setDraft] = useState<DraftExercise[]>([]);

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const mounted = useRef(true);
  const exerciseRequest = useRef(0);
  const setSeq = useRef(0);
  const rememberedWeights = useRef<
    Record<string, { value: string; unit: WeightUnit }>
  >({});

  const rememberWeight = (
    exerciseId: string,
    value: string,
    unit: WeightUnit,
  ) => {
    rememberedWeights.current[exerciseId] = { value, unit };
  };

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      exerciseRequest.current += 1;
    };
  }, []);

  const loadExercises = useCallback(async () => {
    const requestId = ++exerciseRequest.current;
    setExerciseResource({ data: null, loading: true, error: null });

    try {
      const data = await dataStore.listExercises();
      if (!mounted.current || requestId !== exerciseRequest.current) {
        return;
      }
      const sorted = [...data].sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
      );
      setExerciseResource({ data: sorted, loading: false, error: null });
    } catch (error) {
      if (!mounted.current || requestId !== exerciseRequest.current) {
        return;
      }
      setExerciseResource({
        data: null,
        loading: false,
        error: describeExerciseLoadError(error),
      });
    }
  }, []);

  const filteredExercises = useMemo(() => {
    const list = exerciseResource.data ?? [];
    const query = search.trim().toLowerCase();
    if (!query) {
      return list;
    }
    return list.filter((exercise) =>
      exercise.name.toLowerCase().includes(query),
    );
  }, [exerciseResource.data, search]);

  const handleClose = () => {
    if (!submitting) {
      onClose();
    }
  };

  const updateTimeField = (key: keyof TimeFields, value: string) => {
    setTimeFields((current) => ({ ...current, [key]: value }));
    setTimeErrors((current) => {
      if (!current[key] && !current.range) {
        return current;
      }
      return { ...current, [key]: undefined, range: undefined };
    });
  };

  const handleNextFromTime = () => {
    const result = validateDateTimeRange(
      timeFields.startDate,
      timeFields.startTime,
      timeFields.endDate,
      timeFields.endTime,
    );
    if (result.errors) {
      setTimeErrors(result.errors);
      return;
    }
    setTimeErrors({});
    setRange({ start: result.start, end: result.end });
    setStep("exercises");
    if (exerciseResource.data === null && !exerciseResource.loading) {
      void loadExercises();
    }
  };

  const handleSelectExercise = (exercise: Exercise) => {
    const remembered = rememberedWeights.current[exercise.id];
    setSelectedExercise(exercise);
    setEntryValue("");
    setEntryError(undefined);
    setEntryWeight(remembered?.value ?? "");
    setEntryUnitOverride(remembered?.unit ?? null);
    setEntryWeightError(undefined);
    setSubmitError(null);
  };

  const handleEntryValueChange = (value: string) => {
    setEntryValue(value);
    if (entryError) {
      setEntryError(undefined);
    }
  };

  const handleAddSet = () => {
    if (!selectedExercise || submitting) {
      return;
    }
    const parsed = validateTrackingValue(
      entryValue,
      selectedExercise.trackingType,
    );
    const parsedWeight = validateWeightInput(entryWeight, entryUnit);
    setEntryError(parsed.error);
    setEntryWeightError(parsedWeight.error);
    if (parsed.value === null || parsedWeight.error !== undefined) {
      return;
    }

    setSeq.current += 1;
    const set: DraftSet = {
      key: `${selectedExercise.id}-${setSeq.current}`,
      value: parsed.value,
      weightKg: parsedWeight.kg,
      weightUnit: entryUnit,
    };
    setDraft((current) => appendSet(current, selectedExercise, set));
    rememberWeight(selectedExercise.id, entryWeight, entryUnit);
    setEntryValue("");
    setEntryError(undefined);
    setEntryWeightError(undefined);
    setSubmitError(null);
  };

  const handleApplyWeightToAll = () => {
    if (!selectedExercise || submitting) {
      return;
    }
    const parsedWeight = validateWeightInput(entryWeight, entryUnit);
    const weightKg = parsedWeight.kg;
    if (weightKg === null) {
      setEntryWeightError(
        parsedWeight.error ?? "Enter a weight to apply to every set.",
      );
      return;
    }
    const exerciseId = selectedExercise.id;
    const weightUnit = entryUnit;
    setDraft((current) =>
      current.map((item) =>
        item.exercise.id === exerciseId
          ? {
              ...item,
              sets: item.sets.map((set) => ({
                ...set,
                weightKg,
                weightUnit,
              })),
            }
          : item,
      ),
    );
    rememberWeight(exerciseId, entryWeight, weightUnit);
    setEntryWeightError(undefined);
    setSubmitError(null);
  };

  const handleRemoveSet = (exerciseId: string, setKey: string) => {
    setDraft((current) =>
      current
        .map((item) =>
          item.exercise.id === exerciseId
            ? {
                ...item,
                sets: item.sets.filter((set) => set.key !== setKey),
              }
            : item,
        )
        .filter((item) => item.sets.length > 0),
    );
  };

  const handleNextFromExercises = () => {
    let nextDraft = draft;

    if (selectedExercise && entryValue.trim().length > 0) {
      const parsed = validateTrackingValue(
        entryValue,
        selectedExercise.trackingType,
      );
      const parsedWeight = validateWeightInput(entryWeight, entryUnit);
      setEntryError(parsed.error);
      setEntryWeightError(parsedWeight.error);
      if (parsed.value === null || parsedWeight.error !== undefined) {
        return;
      }
      setSeq.current += 1;
      const set: DraftSet = {
        key: `${selectedExercise.id}-${setSeq.current}`,
        value: parsed.value,
        weightKg: parsedWeight.kg,
        weightUnit: entryUnit,
      };
      nextDraft = appendSet(draft, selectedExercise, set);
      setDraft(nextDraft);
      rememberWeight(selectedExercise.id, entryWeight, entryUnit);
      setEntryValue("");
      setEntryError(undefined);
      setEntryWeightError(undefined);
    }

    const totalSets = nextDraft.reduce(
      (sum, item) => sum + item.sets.length,
      0,
    );
    if (totalSets === 0) {
      return;
    }

    setSubmitError(null);
    setStep("review");
  };

  const handleBackToTime = () => {
    if (submitting) {
      return;
    }
    setSubmitError(null);
    setStep("time");
  };

  const handleBackToExercises = () => {
    if (submitting) {
      return;
    }
    setSubmitError(null);
    setStep("exercises");
  };

  const totalSets = draft.reduce((sum, item) => sum + item.sets.length, 0);

  const handleSubmit = async () => {
    if (submitting || !range || totalSets === 0) {
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    let createdWorkoutId: string | null = null;

    try {
      const workout = await dataStore.createWorkout({
        performedAt: range.start.toISOString(),
      });
      createdWorkoutId = workout.id;

      for (const item of draft) {
        const shared = { exerciseId: item.exercise.id };
        for (const set of item.sets) {
          const weight =
            set.weightKg === null
              ? {}
              : { weightKg: set.weightKg, weightUnit: set.weightUnit };
          if (item.exercise.trackingType === "duration") {
            await dataStore.addWorkoutSet(workout.id, {
              ...shared,
              durationSeconds: set.value,
              ...weight,
            });
          } else {
            await dataStore.addWorkoutSet(workout.id, {
              ...shared,
              reps: set.value,
              ...weight,
            });
          }
        }
      }

      await dataStore.finishWorkout(workout.id, {
        finishedAt: range.end.toISOString(),
        durationMinutes: Math.max(
          0,
          Math.round((range.end.getTime() - range.start.getTime()) / 60000),
        ),
      });
      createdWorkoutId = null;
      onLogged();
      onClose();
    } catch (error) {
      if (createdWorkoutId) {
        try {
          await dataStore.deleteWorkout(createdWorkoutId);
        } catch {
          // Best-effort cleanup; the workout stays unfinished if this fails.
        }
      }
      setSubmitError(describeLogWorkoutError(error));
      setSubmitting(false);
    }
  };

  const title =
    step === "time"
      ? "When was it?"
      : step === "exercises"
        ? "What did you do?"
        : "Review workout";

  const selectedSetCount = selectedExercise
    ? (draft.find((item) => item.exercise.id === selectedExercise.id)?.sets
        .length ?? 0)
    : 0;
  const canReview =
    totalSets > 0 ||
    (selectedExercise !== null && entryValue.trim().length > 0);

  return (
    <AppDialog
      visible
      eyebrow="Log workout"
      title={title}
      dismissible={!submitting}
      onRequestClose={handleClose}
    >
      {step === "time" ? (
        <View style={styles.timeStep}>
          <DateTimeFields
            title="Started"
            dateValue={timeFields.startDate}
            timeValue={timeFields.startTime}
            dateError={timeErrors.startDate}
            timeError={timeErrors.startTime}
            disabled={submitting}
            onDateChange={(value) => updateTimeField("startDate", value)}
            onTimeChange={(value) => updateTimeField("startTime", value)}
          />
          <DateTimeFields
            title="Finished"
            dateValue={timeFields.endDate}
            timeValue={timeFields.endTime}
            dateError={timeErrors.endDate}
            timeError={timeErrors.endTime}
            disabled={submitting}
            onDateChange={(value) => updateTimeField("endDate", value)}
            onTimeChange={(value) => updateTimeField("endTime", value)}
          />
          {timeErrors.range ? (
            <Notice tone="error" message={timeErrors.range} />
          ) : null}
          <Text
            style={[styles.hint, { color: palette.inkMuted }]}
            maxFontSizeMultiplier={1.5}
          >
            Set the day and time the workout started and finished. The finish
            time must be after the start time.
          </Text>
        </View>
      ) : null}

      {step === "exercises" ? (
        <View style={styles.exerciseStep}>
          {draft.length > 0 ? (
            <View style={styles.section}>
              <Text
                style={[styles.sectionLabel, { color: palette.inkMuted }]}
                maxFontSizeMultiplier={1.4}
              >
                Workout so far
              </Text>
              <View style={styles.entryList}>
                {draft.map((item) => (
                  <View
                    key={item.exercise.id}
                    style={[
                      styles.entryRow,
                      {
                        backgroundColor: palette.surface,
                        borderColor: palette.ruleSoft,
                      },
                    ]}
                  >
                    <Text
                      style={[styles.entryName, { color: palette.ink }]}
                      maxFontSizeMultiplier={1.4}
                    >
                      {item.exercise.name}
                    </Text>
                    <View style={styles.draftSets}>
                      {item.sets.map((set, index) => (
                        <View key={set.key} style={styles.draftSetRow}>
                          <Text
                            style={[
                              styles.entryMeta,
                              { color: palette.inkMuted },
                            ]}
                            maxFontSizeMultiplier={1.5}
                          >
                            {`Set ${index + 1} · ${formatSetValue(
                              item.exercise,
                              set.value,
                              set.weightKg,
                              set.weightUnit,
                            )}`}
                          </Text>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Remove set ${index + 1} of ${item.exercise.name}`}
                            disabled={submitting}
                            onPress={() =>
                              handleRemoveSet(item.exercise.id, set.key)
                            }
                            hitSlop={2}
                            style={({ pressed }) => [
                              styles.removeButton,
                              Platform.OS === "web" ? styles.pointer : null,
                              { opacity: pressed ? 0.55 : 1 },
                            ]}
                          >
                            <Feather
                              name="x"
                              size={16}
                              color={palette.inkMuted}
                            />
                          </Pressable>
                        </View>
                      ))}
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          <View style={styles.section}>
            <Text
              style={[styles.sectionLabel, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.4}
            >
              Choose an exercise
            </Text>
            <TextField
              label="Search"
              placeholder="Search exercises"
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              editable={!submitting}
            />

            {exerciseResource.loading ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator size="small" color={palette.ink} />
                <Text
                  style={[styles.stateText, { color: palette.inkMuted }]}
                  maxFontSizeMultiplier={1.5}
                >
                  Loading exercises…
                </Text>
              </View>
            ) : null}

            {exerciseResource.error ? (
              <View style={styles.errorGroup}>
                <Notice tone="error" message={exerciseResource.error} />
                <View style={styles.retryRow}>
                  <DialogButton
                    label="Try again"
                    variant="secondary"
                    onPress={() => void loadExercises()}
                  />
                </View>
              </View>
            ) : null}

            {exerciseResource.data ? (
              filteredExercises.length > 0 ? (
                <View style={styles.exerciseList}>
                  {filteredExercises.map((exercise) => {
                    const selected = selectedExercise?.id === exercise.id;
                    return (
                      <Pressable
                        key={exercise.id}
                        accessibilityRole="button"
                        accessibilityLabel={`${exercise.name}, ${
                          exercise.trackingType === "duration"
                            ? "duration"
                            : "reps"
                        }`}
                        accessibilityState={{ selected }}
                        disabled={submitting}
                        onPress={() => handleSelectExercise(exercise)}
                        style={({ pressed }) => [
                          styles.exerciseRow,
                          Platform.OS === "web" ? styles.pointer : null,
                          {
                            backgroundColor: selected
                              ? palette.ink
                              : palette.surface,
                            borderColor: selected
                              ? palette.ink
                              : palette.ruleSoft,
                            opacity: pressed ? 0.72 : 1,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.exerciseName,
                            { color: selected ? palette.bg : palette.ink },
                          ]}
                          maxFontSizeMultiplier={1.5}
                        >
                          {exercise.name}
                        </Text>
                        <Text
                          style={[
                            styles.exerciseTag,
                            {
                              color: selected
                                ? palette.bg
                                : palette.inkMuted,
                            },
                          ]}
                          maxFontSizeMultiplier={1.4}
                        >
                          {exercise.trackingType === "duration"
                            ? "Duration"
                            : "Reps"}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : (
                <Text
                  style={[styles.emptyText, { color: palette.inkMuted }]}
                  maxFontSizeMultiplier={1.5}
                >
                  {exerciseResource.data.length === 0
                    ? "No exercises yet. Add one in the Exercises tab first."
                    : `No exercises match "${search.trim()}".`}
                </Text>
              )
            ) : null}
          </View>

          {selectedExercise ? (
            <View style={styles.section}>
              <TextField
                label={
                  selectedExercise.trackingType === "duration"
                    ? "Duration (seconds)"
                    : "Reps"
                }
                placeholder={
                  selectedExercise.trackingType === "duration"
                    ? "e.g. 45"
                    : "e.g. 10"
                }
                helper={`Set ${selectedSetCount + 1} · ${
                  selectedExercise.name
                } · ${
                  selectedExercise.trackingType === "duration"
                    ? "tracked in seconds"
                    : "tracked in reps"
                }`}
                value={entryValue}
                error={entryError}
                onChangeText={handleEntryValueChange}
                maxLength={7}
                keyboardType="number-pad"
                returnKeyType="done"
                submitBehavior="submit"
                onSubmitEditing={handleAddSet}
                editable={!submitting}
              />
              <WeightInput
                unit={entryUnit}
                onUnitChange={(unit) => {
                  setEntryUnitOverride(unit);
                  if (entryWeightError) {
                    setEntryWeightError(undefined);
                  }
                }}
                value={entryWeight}
                onChangeText={(text) => {
                  setEntryWeight(text);
                  if (entryWeightError) {
                    setEntryWeightError(undefined);
                  }
                }}
                error={entryWeightError}
                disabled={submitting}
                onSubmitEditing={handleAddSet}
              />
              <View style={styles.addRow}>
                <DialogButton
                  label="Add set"
                  variant="secondary"
                  disabled={submitting}
                  onPress={handleAddSet}
                />
                {selectedSetCount > 0 ? (
                  <DialogButton
                    label="Apply to all sets"
                    variant="secondary"
                    disabled={submitting}
                    onPress={handleApplyWeightToAll}
                  />
                ) : null}
              </View>
            </View>
          ) : null}
        </View>
      ) : null}

      {step === "review" && range ? (
        <View style={styles.review}>
          <View
            style={[
              styles.reviewCard,
              {
                backgroundColor: palette.surface,
                borderColor: palette.ruleSoft,
              },
            ]}
          >
            <Text
              style={[styles.sectionLabel, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.4}
            >
              When
            </Text>
            <View style={styles.reviewRow}>
              <Text
                style={[styles.reviewKey, { color: palette.inkMuted }]}
                maxFontSizeMultiplier={1.4}
              >
                Started
              </Text>
              <Text
                style={[styles.reviewValue, { color: palette.ink }]}
                maxFontSizeMultiplier={1.5}
              >
                {formatWhen(range.start)}
              </Text>
            </View>
            <View style={styles.reviewRow}>
              <Text
                style={[styles.reviewKey, { color: palette.inkMuted }]}
                maxFontSizeMultiplier={1.4}
              >
                Finished
              </Text>
              <Text
                style={[styles.reviewValue, { color: palette.ink }]}
                maxFontSizeMultiplier={1.5}
              >
                {formatWhen(range.end)}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.reviewCard,
              {
                backgroundColor: palette.surface,
                borderColor: palette.ruleSoft,
              },
            ]}
          >
            <Text
              style={[styles.sectionLabel, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.4}
            >
              Exercises
            </Text>
            {draft.map((item) => (
              <View key={item.exercise.id} style={styles.reviewExercise}>
                <Text
                  style={[styles.reviewEntryName, { color: palette.ink }]}
                  maxFontSizeMultiplier={1.5}
                >
                  {item.exercise.name}
                </Text>
                {item.sets.map((set, index) => (
                  <View key={set.key} style={styles.reviewSetRow}>
                    <Text
                      style={[styles.reviewKey, { color: palette.inkMuted }]}
                      maxFontSizeMultiplier={1.4}
                    >
                      {`Set ${index + 1}`}
                    </Text>
                    <Text
                      style={[styles.reviewValue, { color: palette.ink }]}
                      maxFontSizeMultiplier={1.5}
                    >
                      {formatSetValue(
                        item.exercise,
                        set.value,
                        set.weightKg,
                        set.weightUnit,
                      )}
                    </Text>
                  </View>
                ))}
              </View>
            ))}
          </View>

          {submitError ? <Notice tone="error" message={submitError} /> : null}
        </View>
      ) : null}

      <View style={styles.actions}>
        {step === "time" ? (
          <>
            <DialogButton
              label="Cancel"
              variant="secondary"
              disabled={submitting}
              onPress={handleClose}
            />
            <DialogButton
              label="Next"
              disabled={submitting}
              onPress={handleNextFromTime}
            />
          </>
        ) : step === "exercises" ? (
          <>
            <DialogButton
              label="Back"
              variant="secondary"
              disabled={submitting}
              onPress={handleBackToTime}
            />
            <DialogButton
              label="Review"
              disabled={!canReview}
              onPress={handleNextFromExercises}
            />
          </>
        ) : (
          <>
            <DialogButton
              label="Back"
              variant="secondary"
              disabled={submitting}
              onPress={handleBackToExercises}
            />
            <DialogButton
              label="Log workout"
              loadingLabel="Logging…"
              loading={submitting}
              onPress={() => void handleSubmit()}
            />
          </>
        )}
      </View>
    </AppDialog>
  );
}

const styles = StyleSheet.create({
  pointer: {
    cursor: "pointer",
  },
  timeStep: {
    gap: space.lg,
  },
  exerciseStep: {
    gap: space.lg,
  },
  hint: {
    fontFamily: fonts.body,
    fontSize: 12.5,
    lineHeight: 18,
  },
  section: {
    gap: space.sm,
  },
  sectionLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 1.2,
    lineHeight: 16,
    textTransform: "uppercase",
  },
  entryList: {
    gap: space.sm,
  },
  entryRow: {
    gap: space.xs,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingLeft: space.md,
    paddingRight: space.xs,
    paddingVertical: space.sm,
  },
  entryName: {
    fontFamily: fonts.displaySemi,
    fontSize: 15,
    lineHeight: 20,
  },
  draftSets: {
    gap: 2,
  },
  draftSetRow: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },
  entryMeta: {
    flexShrink: 1,
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  removeButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingVertical: space.sm,
  },
  stateText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 20,
  },
  errorGroup: {
    gap: space.sm,
  },
  retryRow: {
    flexDirection: "row",
  },
  exerciseList: {
    gap: space.xs,
  },
  exerciseRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.md,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  exerciseName: {
    flex: 1,
    fontFamily: fonts.bodyMedium,
    fontSize: 15,
    lineHeight: 20,
  },
  exerciseTag: {
    fontFamily: fonts.monoMedium,
    fontSize: 9,
    letterSpacing: 1,
    lineHeight: 13,
    textTransform: "uppercase",
  },
  emptyText: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    paddingVertical: space.xs,
  },
  addRow: {
    flexDirection: "row",
    gap: space.sm,
  },
  review: {
    gap: space.lg,
  },
  reviewCard: {
    gap: space.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.md,
  },
  reviewRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: space.md,
  },
  reviewKey: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.1,
    lineHeight: 15,
    textTransform: "uppercase",
  },
  reviewValue: {
    flexShrink: 1,
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "right",
  },
  reviewEntryName: {
    fontFamily: fonts.displaySemi,
    fontSize: 15,
    lineHeight: 20,
  },
  reviewExercise: {
    gap: 4,
  },
  reviewSetRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.md,
    paddingLeft: space.sm,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
});
