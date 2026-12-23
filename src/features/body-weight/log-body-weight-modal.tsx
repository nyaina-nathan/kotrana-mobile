import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { AppDialog, DialogButton } from "@/components/app-dialog";
import { Notice } from "@/components/notice";
import { TextField } from "@/components/text-field";
import { todayLocalDate } from "@/features/body-weight/date";
import { LogBodyWeightModalProps } from "@/features/body-weight/types";
import { MeasuredOnField } from "@/features/body-weight/measured-on-field";
import {
  describeSaveBodyWeightError,
  validateBodyWeightInput,
  validateMeasuredOn,
} from "@/features/body-weight/validation";
import { useWeightUnit } from "@/features/preferences/weight-unit-provider";
import { dataStore } from "@/lib/data/store";
import { useTheme } from "@/theme/theme-provider";
import { fonts, space } from "@/theme/tokens";

export function LogBodyWeightModal({
  onClose,
  onRecorded,
}: LogBodyWeightModalProps) {
  const { palette } = useTheme();
  const { weightUnit } = useWeightUnit();

  const [weight, setWeight] = useState("");
  const [measuredOn, setMeasuredOn] = useState(() => todayLocalDate());
  const [weightError, setWeightError] = useState<string | undefined>();
  const [dateError, setDateError] = useState<string | undefined>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const handleWeightChange = (value: string) => {
    setWeight(value);
    if (weightError) {
      setWeightError(undefined);
    }
    if (submitError) {
      setSubmitError(null);
    }
  };

  const handleDateChange = (value: string) => {
    setMeasuredOn(value);
    if (dateError) {
      setDateError(undefined);
    }
    if (submitError) {
      setSubmitError(null);
    }
  };

  const handleClose = () => {
    if (!submitting) {
      onClose();
    }
  };

  const handleSubmit = async () => {
    if (submitting) {
      return;
    }

    const parsedWeight = validateBodyWeightInput(weight, weightUnit);
    const parsedDate = validateMeasuredOn(measuredOn);
    setWeightError(parsedWeight.error);
    setDateError(parsedDate.error);
    setSubmitError(null);
    if (parsedWeight.kg === null || parsedDate.date === null) {
      return;
    }

    setSubmitting(true);
    try {
      await dataStore.createBodyWeight({
        weightKg: parsedWeight.kg,
        measuredOn: parsedDate.date,
      });
      onRecorded?.();
      onClose();
    } catch (error) {
      if (mounted.current) {
        setSubmitError(describeSaveBodyWeightError(error));
        setSubmitting(false);
      }
    }
  };

  return (
    <AppDialog
      visible
      eyebrow="Body weight"
      title="Record a weight"
      dismissible={!submitting}
      onRequestClose={handleClose}
    >
      <View style={styles.body}>
        <TextField
          label={`Weight (${weightUnit})`}
          placeholder={weightUnit === "kg" ? "e.g. 72.4" : "e.g. 159.6"}
          helper="Stored in kilograms and shown in your preferred unit."
          value={weight}
          error={weightError}
          onChangeText={handleWeightChange}
          maxLength={7}
          keyboardType="decimal-pad"
          returnKeyType="done"
          submitBehavior="submit"
          onSubmitEditing={() => void handleSubmit()}
          editable={!submitting}
        />

        <MeasuredOnField
          value={measuredOn}
          error={dateError}
          disabled={submitting}
          onChangeText={handleDateChange}
        />

        <Text
          style={[styles.hint, { color: palette.inkMuted }]}
          maxFontSizeMultiplier={1.5}
        >
          Leave the date as today, or choose an earlier day to add a past
          reading to your history.
        </Text>

        {submitError ? <Notice tone="error" message={submitError} /> : null}
      </View>

      <View style={styles.actions}>
        <DialogButton
          label="Cancel"
          variant="secondary"
          disabled={submitting}
          onPress={handleClose}
        />
        <DialogButton
          label="Record weight"
          loadingLabel="Saving…"
          loading={submitting}
          onPress={() => void handleSubmit()}
        />
      </View>
    </AppDialog>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: space.lg,
  },
  hint: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  actions: {
    flexDirection: "row",
    gap: space.md,
  },
});
