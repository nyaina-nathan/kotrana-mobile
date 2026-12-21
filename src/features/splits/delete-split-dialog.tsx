import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { AppDialog, DialogButton } from "@/components/app-dialog";
import { Notice } from "@/components/notice";
import { getSplitSummary } from "@/features/splits/days";
import { getSplitDeleteFailure } from "@/features/splits/validation";
import type { Split } from "@/lib/api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, space } from "@/theme/tokens";

type DeleteSplitDialogProps = {
  visible: boolean;
  split: Split | null;
  onClose: () => void;
  onConfirm: (split: Split) => Promise<void>;
  onStale: () => void;
};

export function DeleteSplitDialog({
  visible,
  split,
  onClose,
  onConfirm,
  onStale,
}: DeleteSplitDialogProps) {
  const { palette } = useTheme();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const summary = split ? getSplitSummary(split.days) : "";

  const handleClose = () => {
    if (!submitting) {
      onClose();
    }
  };

  const handleConfirm = async () => {
    if (!split || submitting) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await onConfirm(split);
    } catch (caught) {
      const failure = getSplitDeleteFailure(caught);
      setError(failure.message);
      setSubmitting(false);
      if (failure.stale) {
        onStale();
      }
    }
  };

  return (
    <AppDialog
      visible={visible && split !== null}
      eyebrow="Split library"
      title="Delete split?"
      dismissible={!submitting}
      onRequestClose={handleClose}
    >
      {error ? <Notice tone="error" message={error} /> : null}

      <Text
        style={[styles.body, { color: palette.inkMuted }]}
        maxFontSizeMultiplier={1.5}
      >
        Delete the{" "}
        <Text style={[styles.name, { color: palette.ink }]}>{summary}</Text>{" "}
        split? It will be removed from your library.
        {split?.isActive
          ? " Home will have no active split until you activate another."
          : ""}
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
    </AppDialog>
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
