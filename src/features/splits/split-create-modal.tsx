import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { AppDialog, DialogButton } from "@/components/app-dialog";
import { AppSwitch } from "@/components/app-switch";
import { Notice } from "@/components/notice";
import { TextField } from "@/components/text-field";
import {
  createDefaultSplitDays,
  formatWeekdayLabel,
} from "@/features/splits/days";
import { SplitDayFields } from "@/features/splits/split-day-fields";
import {
  getSplitSaveFailure,
  hasSplitErrors,
  trimSplitDays,
  validateSplitDays,
  validateSplitName,
  type SplitFormErrors,
} from "@/features/splits/validation";
import type {
  CreateSplitInput,
  SplitDays,
  Weekday,
} from "@/lib/api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

type SplitCreateModalProps = {
  visible: boolean;
  onClose: () => void;
  onCreate: (input: CreateSplitInput) => Promise<void>;
};

export function SplitCreateModal({
  visible,
  onClose,
  onCreate,
}: SplitCreateModalProps) {
  const { palette } = useTheme();

  const [name, setName] = useState("");
  const [days, setDays] = useState<SplitDays>(() => createDefaultSplitDays());
  const [active, setActive] = useState(false);
  const [errors, setErrors] = useState<SplitFormErrors>({});
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleClose = () => {
    if (!submitting) {
      onClose();
    }
  };

  const handleNameChange = (value: string) => {
    setName(value);
    if (errors.name) {
      setErrors((current) => ({ ...current, name: undefined }));
    }
    if (formMessage) {
      setFormMessage(null);
    }
  };

  const handleDayChange = (weekday: Weekday, value: string) => {
    setDays((current) => ({ ...current, [weekday]: value }));
    if (errors[weekday]) {
      setErrors((current) => ({ ...current, [weekday]: undefined }));
    }
    if (formMessage) {
      setFormMessage(null);
    }
  };

  const handleSubmit = async () => {
    if (submitting) {
      return;
    }

    const nextErrors: SplitFormErrors = validateSplitDays(days);
    const nameError = validateSplitName(name);
    if (nameError) {
      nextErrors.name = nameError;
    }
    if (hasSplitErrors(nextErrors)) {
      setErrors(nextErrors);
      const firstInvalid = Object.keys(nextErrors).find(
        (key) => key !== "name" && nextErrors[key as Weekday],
      );
      setFormMessage(
        nameError ??
          (firstInvalid
            ? `Enter a label for ${formatWeekdayLabel(firstInvalid as Weekday)}.`
            : "Enter a label for every day. Use Rest for rest days."),
      );
      return;
    }

    setSubmitting(true);
    setErrors({});
    setFormMessage(null);

    try {
      await onCreate({
        name: name.trim(),
        days: trimSplitDays(days),
        isActive: active,
      });
      onClose();
    } catch (error) {
      const failure = getSplitSaveFailure(error);
      setErrors(failure.fields);
      setFormMessage(
        failure.message ??
          (hasSplitErrors(failure.fields)
            ? "Check the highlighted fields and try again."
            : "Couldn't create the split. Try again."),
      );
      setSubmitting(false);
    }
  };

  return (
    <AppDialog
      visible={visible}
      eyebrow="Split library"
      title="New split"
      dismissible={!submitting}
      onRequestClose={handleClose}
    >
      {formMessage ? <Notice tone="error" message={formMessage} /> : null}

      <TextField
        label="Split name"
        value={name}
        error={errors.name}
        onChangeText={handleNameChange}
        placeholder="Push Pull Legs"
        maxLength={60}
        autoCapitalize="words"
        editable={!submitting}
      />

      <View
        style={[
          styles.toggleRow,
          {
            backgroundColor: palette.surface,
            borderColor: palette.ruleSoft,
          },
        ]}
      >
        <View style={styles.toggleText}>
          <Text
            style={[styles.toggleTitle, { color: palette.ink }]}
            maxFontSizeMultiplier={1.4}
          >
            Make active
          </Text>
          <Text
            style={[styles.toggleHint, { color: palette.inkMuted }]}
            maxFontSizeMultiplier={1.5}
          >
            {"Home will use this split for today's session."}
          </Text>
        </View>
        <AppSwitch
          value={active}
          onChange={setActive}
          accessibilityLabel="Make active"
          accessibilityHint="Uses this split for today's session on Home"
          disabled={submitting}
        />
      </View>

      <View style={styles.schedule}>
        <View style={styles.scheduleHeader}>
          <Text
            style={[styles.sectionLabel, { color: palette.ink }]}
            maxFontSizeMultiplier={1.4}
          >
            Weekly schedule
          </Text>
          <Text
            style={[styles.scheduleHint, { color: palette.inkMuted }]}
            maxFontSizeMultiplier={1.5}
          >
            Use Rest for days off. You can change these later.
          </Text>
        </View>

        <SplitDayFields
          values={days}
          errors={errors}
          disabled={submitting}
          onChange={handleDayChange}
        />
      </View>

      <View style={styles.actions}>
        <DialogButton
          label="Cancel"
          variant="secondary"
          disabled={submitting}
          onPress={handleClose}
        />
        <DialogButton
          label="Create split"
          loadingLabel="Creating…"
          loading={submitting}
          onPress={() => void handleSubmit()}
        />
      </View>
    </AppDialog>
  );
}

const styles = StyleSheet.create({
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    padding: space.md,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  toggleText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  toggleTitle: {
    fontFamily: fonts.displaySemi,
    fontSize: 16,
    letterSpacing: -0.1,
    lineHeight: 21,
  },
  toggleHint: {
    fontFamily: fonts.body,
    fontSize: 13.5,
    lineHeight: 19,
  },
  schedule: {
    gap: space.sm,
  },
  scheduleHeader: {
    gap: 2,
  },
  sectionLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 1.2,
    lineHeight: 16,
    textTransform: "uppercase",
  },
  scheduleHint: {
    fontFamily: fonts.body,
    fontSize: 13.5,
    lineHeight: 19,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
});
