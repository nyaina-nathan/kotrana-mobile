import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Notice } from "@/components/notice";
import { DialogButton, ExerciseDialog } from "@/features/exercises/exercise-dialog";
import { getExerciseDeleteFailure } from "@/features/exercises/validation";
import type { Exercise } from "@/lib/api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, space } from "@/theme/tokens";

type DeleteExerciseModalProps = {
  visible: boolean;
  exercise: Exercise | null;
  onClose: () => void;
  onConfirm: (exercise: Exercise) => Promise<void>;
  onStale: () => void;
};

export function DeleteExerciseModal({
  visible,
  exercise,
  onClose,
  onConfirm,
  onStale,
}: DeleteExerciseModalProps) {
  const { palette } = useTheme();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleClose = () => {
    if (!submitting) {
      onClose();
    }
  };

  const handleConfirm = async () => {
    if (!exercise || submitting) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await onConfirm(exercise);
      onClose();
    } catch (caught) {
      const failure = getExerciseDeleteFailure(caught);
      setError(failure.message);
      setSubmitting(false);
      if (failure.stale) {
        onStale();
      }
    }
  };

  return (
    <ExerciseDialog
      visible={visible && exercise !== null}
      eyebrow="Exercise library"
      title="Delete exercise?"
      dismissible={!submitting}
      onRequestClose={handleClose}
    >
      {error ? <Notice tone="error" message={error} /> : null}

      <Text
        style={[styles.body, { color: palette.inkMuted }]}
        maxFontSizeMultiplier={1.5}
      >
        Delete{" "}
        <Text style={[styles.name, { color: palette.ink }]}>
          {exercise?.name}
        </Text>
        ? It will be removed from your library.
      </Text>

      <View style={styles.actions}>
        <DialogButton
          label="Cancel"
          variant="secondary"
          disabled={submitting}
          onPress={handleClose}
        />
        <DialogButton
          label="Delete"
          loadingLabel="Deleting…"
          loading={submitting}
          variant="danger"
          onPress={() => void handleConfirm()}
        />
      </View>
    </ExerciseDialog>
  );
}

const styles = StyleSheet.create({
  body: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 23,
  },
  name: {
    fontFamily: fonts.bodyMedium,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
});
