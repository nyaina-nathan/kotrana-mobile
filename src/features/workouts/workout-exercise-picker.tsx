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
import {
  describeExerciseLoadError,
  describeWorkoutActionError,
} from "@/features/workouts/validation";
import { getExercises, type Exercise } from "@/lib/api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

type PickerMode = "start" | "add";

type ExerciseResource = {
  data: Exercise[] | null;
  loading: boolean;
  error: string | null;
};

async function fetchSortedExercises(): Promise<Exercise[]> {
  const data = await getExercises();
  return [...data].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
  );
}

type WorkoutExercisePickerProps = {
  mode: PickerMode;
  excludeIds?: string[];
  onClose: () => void;
  onConfirm: (exercises: Exercise[]) => Promise<void>;
};

export function WorkoutExercisePicker({
  mode,
  excludeIds = [],
  onClose,
  onConfirm,
}: WorkoutExercisePickerProps) {
  const { palette } = useTheme();
  const [resource, setResource] = useState<ExerciseResource>({
    data: null,
    loading: true,
    error: null,
  });
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const mounted = useRef(true);
  const requestId = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      requestId.current += 1;
    };
  }, []);

  const loadExercises = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const sorted = await fetchSortedExercises();
      if (!mounted.current || id !== requestId.current) {
        return;
      }
      setResource({ data: sorted, loading: false, error: null });
    } catch (error) {
      if (!mounted.current || id !== requestId.current) {
        return;
      }
      setResource({
        data: null,
        loading: false,
        error: describeExerciseLoadError(error),
      });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const id = ++requestId.current;
    const run = async () => {
      try {
        const sorted = await fetchSortedExercises();
        if (cancelled || id !== requestId.current) {
          return;
        }
        setResource({ data: sorted, loading: false, error: null });
      } catch (error) {
        if (cancelled || id !== requestId.current) {
          return;
        }
        setResource({
          data: null,
          loading: false,
          error: describeExerciseLoadError(error),
        });
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRetry = () => {
    setResource({ data: null, loading: true, error: null });
    void loadExercises();
  };

  const excluded = useMemo(() => new Set(excludeIds), [excludeIds]);

  const available = useMemo(
    () => (resource.data ?? []).filter((exercise) => !excluded.has(exercise.id)),
    [excluded, resource.data],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return available;
    }
    return available.filter((exercise) =>
      exercise.name.toLowerCase().includes(query),
    );
  }, [available, search]);

  const handleToggle = (exerciseId: string) => {
    if (submitting) {
      return;
    }
    setSubmitError(null);
    setSelectedIds((current) =>
      current.includes(exerciseId)
        ? current.filter((id) => id !== exerciseId)
        : [...current, exerciseId],
    );
  };

  const handleConfirm = async () => {
    if (submitting || selectedIds.length === 0 || !resource.data) {
      return;
    }
    const byId = new Map(resource.data.map((exercise) => [exercise.id, exercise]));
    const chosen = selectedIds
      .map((id) => byId.get(id))
      .filter((exercise): exercise is Exercise => exercise !== undefined);
    if (chosen.length === 0) {
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      await onConfirm(chosen);
    } catch (error) {
      if (mounted.current) {
        setSubmitError(
          describeWorkoutActionError(
            error,
            mode === "start"
              ? "Couldn't start the workout. Try again."
              : "Couldn't add exercises. Try again.",
          ),
        );
        setSubmitting(false);
      }
      return;
    }
    if (mounted.current) {
      setSubmitting(false);
    }
  };

  const selecting = mode === "start" ? "Start workout" : "Add to workout";
  const selectedCount = selectedIds.length;

  return (
    <AppDialog
      visible
      eyebrow={mode === "start" ? "New workout" : "Active workout"}
      title={
        mode === "start" ? "What will you train?" : "Add an exercise"
      }
      dismissible={!submitting}
      onRequestClose={() => {
        if (!submitting) {
          onClose();
        }
      }}
    >
      <View style={styles.body}>
        {selectedCount > 0 ? (
          <Text
            style={[styles.selectedSummary, { color: palette.ink }]}
            maxFontSizeMultiplier={1.4}
          >
            {selectedCount} selected
          </Text>
        ) : null}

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

        {resource.loading ? (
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

        {resource.error ? (
          <View style={styles.errorGroup}>
            <Notice tone="error" message={resource.error} />
            <View style={styles.retryRow}>
              <DialogButton
                label="Try again"
                variant="secondary"
                onPress={handleRetry}
              />
            </View>
          </View>
        ) : null}

        {resource.data ? (
          filtered.length > 0 ? (
            <View style={styles.list}>
              {filtered.map((exercise) => {
                const selected = selectedIds.includes(exercise.id);
                return (
                  <Pressable
                    key={exercise.id}
                    accessibilityRole="checkbox"
                    accessibilityLabel={`${exercise.name}, ${
                      exercise.trackingType === "duration" ? "duration" : "reps"
                    }`}
                    accessibilityState={{ checked: selected, disabled: submitting }}
                    disabled={submitting}
                    onPress={() => handleToggle(exercise.id)}
                    style={({ pressed }) => [
                      styles.row,
                      Platform.OS === "web" ? styles.pointer : null,
                      {
                        backgroundColor: selected
                          ? palette.ink
                          : palette.surface,
                        borderColor: selected ? palette.ink : palette.ruleSoft,
                        opacity: pressed ? 0.72 : 1,
                      },
                    ]}
                  >
                    <View style={styles.rowMain}>
                      <Text
                        style={[
                          styles.name,
                          { color: selected ? palette.bg : palette.ink },
                        ]}
                        maxFontSizeMultiplier={1.5}
                      >
                        {exercise.name}
                      </Text>
                      <Text
                        style={[
                          styles.tag,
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
                    </View>
                    {selected ? (
                      <Feather name="check" size={18} color={palette.bg} />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <Text
              style={[styles.emptyText, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.5}
            >
              {resource.data.length === 0
                ? "No exercises yet. Add one in the Exercises tab first."
                : available.length === 0
                  ? "Every exercise is already in this workout."
                  : `No exercises match "${search.trim()}".`}
            </Text>
          )
        ) : null}

        {submitError ? <Notice tone="error" message={submitError} /> : null}
      </View>

      <View style={styles.actions}>
        <DialogButton
          label="Cancel"
          variant="secondary"
          disabled={submitting}
          onPress={onClose}
        />
        <DialogButton
          label={selecting}
          loadingLabel={
            mode === "start" ? "Starting…" : "Adding…"
          }
          loading={submitting}
          disabled={selectedCount === 0}
          onPress={() => void handleConfirm()}
        />
      </View>
    </AppDialog>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: space.lg,
  },
  selectedSummary: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.2,
    lineHeight: 14,
    textTransform: "uppercase",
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
  list: {
    gap: space.xs,
  },
  row: {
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
  rowMain: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },
  name: {
    flex: 1,
    fontFamily: fonts.bodyMedium,
    fontSize: 15,
    lineHeight: 20,
  },
  tag: {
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
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
  pointer: {
    cursor: "pointer",
  },
});
