import { useRef, useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type TextInputInstance,
} from "react-native";

import { Notice } from "@/components/notice";
import { TextField } from "@/components/text-field";
import { DialogButton, ExerciseDialog } from "@/features/exercises/exercise-dialog";
import {
  EXERCISE_NAME_MAX_LENGTH,
  getExerciseSaveFailure,
  validateExerciseName,
} from "@/features/exercises/validation";
import type {
  CreateExerciseInput,
  Exercise,
  TrackingType,
  UpdateExerciseInput,
} from "@/lib/api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

const TRACKING_OPTIONS: { value: TrackingType; label: string }[] = [
  { value: "reps", label: "Reps" },
  { value: "duration", label: "Duration" },
];

type ExerciseFormModalProps = {
  visible: boolean;
  mode: "create" | "edit";
  exercise: Exercise | null;
  onClose: () => void;
  onCreate: (input: CreateExerciseInput) => Promise<void>;
  onUpdate: (id: string, input: UpdateExerciseInput) => Promise<void>;
  onStale: () => void;
};

export function ExerciseFormModal({
  visible,
  mode,
  exercise,
  onClose,
  onCreate,
  onUpdate,
  onStale,
}: ExerciseFormModalProps) {
  const { palette } = useTheme();
  const editing = mode === "edit" && exercise !== null;

  const [name, setName] = useState(editing ? exercise.name : "");
  const [trackingType, setTrackingType] = useState<TrackingType>("reps");
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const nameRef = useRef<TextInputInstance>(null);

  const handleClose = () => {
    if (!submitting) {
      onClose();
    }
  };

  const handleNameChange = (value: string) => {
    setName(value);
    if (nameError) {
      setNameError(undefined);
    }
    if (formMessage) {
      setFormMessage(null);
    }
  };

  const handleSubmit = async () => {
    if (submitting) {
      return;
    }

    const validationError = validateExerciseName(name);
    if (validationError) {
      setNameError(validationError);
      setFormMessage(null);
      nameRef.current?.focus();
      return;
    }

    const trimmedName = name.trim();
    setSubmitting(true);
    setNameError(undefined);
    setFormMessage(null);

    try {
      if (editing && exercise) {
        await onUpdate(exercise.id, { name: trimmedName });
      } else {
        await onCreate({ name: trimmedName, trackingType });
      }
      onClose();
    } catch (error) {
      const failure = getExerciseSaveFailure(error, editing ? "edit" : "create");
      setNameError(failure.fields.name);
      setFormMessage(failure.message);
      setSubmitting(false);
      if (failure.stale) {
        onStale();
      }
      if (failure.fields.name) {
        nameRef.current?.focus();
      }
    }
  };

  return (
    <ExerciseDialog
      visible={visible}
      eyebrow="Exercise library"
      title={editing ? "Edit exercise" : "New exercise"}
      dismissible={!submitting}
      onShow={() => nameRef.current?.focus()}
      onRequestClose={handleClose}
    >
      {formMessage ? <Notice tone="error" message={formMessage} /> : null}

      <View style={styles.fields}>
        <TextField
          ref={nameRef}
          label="Exercise name"
          placeholder="e.g. Pike push-up"
          value={name}
          onChangeText={handleNameChange}
          error={nameError}
          maxLength={EXERCISE_NAME_MAX_LENGTH}
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="done"
          submitBehavior="submit"
          onSubmitEditing={() => void handleSubmit()}
          editable={!submitting}
        />

        {!editing ? (
          <View style={styles.fieldGroup}>
            <Text
              style={[styles.label, { color: palette.ink }]}
              maxFontSizeMultiplier={1.5}
            >
              Tracking type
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
              {TRACKING_OPTIONS.map((option) => {
                const selected = trackingType === option.value;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="radio"
                    accessibilityLabel={option.label}
                    accessibilityState={{
                      checked: selected,
                      disabled: submitting,
                    }}
                    aria-checked={selected}
                    disabled={submitting}
                    onPress={() => setTrackingType(option.value)}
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
          </View>
        ) : null}
      </View>

      <View style={styles.actions}>
        <DialogButton
          label="Cancel"
          variant="secondary"
          disabled={submitting}
          onPress={handleClose}
        />
        <DialogButton
          label={editing ? "Save changes" : "Create exercise"}
          loadingLabel={editing ? "Saving…" : "Creating…"}
          loading={submitting}
          onPress={() => void handleSubmit()}
        />
      </View>
    </ExerciseDialog>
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
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
  pointer: {
    cursor: "pointer",
  },
});
