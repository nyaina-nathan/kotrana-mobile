import Feather from "@expo/vector-icons/Feather";
import { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppSwitch } from "@/components/app-switch";
import { Notice } from "@/components/notice";
import { TextField } from "@/components/text-field";
import {
  WEEKDAYS,
  cloneSplitDays,
  formatWeekdayLabel,
  getSplitSummary,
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
  Split,
  SplitDays,
  UpdateSplitInput,
  Weekday,
} from "@/lib/api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

type SplitEditorProps = {
  split: Split;
  onBack: () => void;
  onSave: (id: string, input: UpdateSplitInput) => Promise<Split>;
  onDeletePress: () => void;
  onStale: () => void;
};

export function SplitEditor({
  split,
  onBack,
  onSave,
  onDeletePress,
  onStale,
}: SplitEditorProps) {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const [baseline, setBaseline] = useState(() => ({
    name: split.name,
    days: cloneSplitDays(split.days),
    isActive: split.isActive,
  }));
  const [name, setName] = useState(split.name);
  const [days, setDays] = useState<SplitDays>(() => cloneSplitDays(split.days));
  const [active, setActive] = useState(split.isActive);
  const [editing, setEditing] = useState(false);
  const [errors, setErrors] = useState<SplitFormErrors>({});
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const wide = width >= 900;
  const gutter = wide ? 48 : 20;
  const titleSize = wide
    ? 52
    : Math.min(42, Math.max(34, Math.round(width * 0.105)));
  const summary = getSplitSummary(split.days);
  const displayName = name.trim() || split.name;

  const dirty =
    name.trim() !== baseline.name.trim() ||
    active !== baseline.isActive ||
    WEEKDAYS.some((weekday) => days[weekday] !== baseline.days[weekday]);
  const saveDisabled = !dirty || saving;

  const clearMessages = () => {
    if (formMessage) {
      setFormMessage(null);
    }
    if (savedMessage) {
      setSavedMessage(null);
    }
  };

  const handleNameChange = (value: string) => {
    setName(value);
    if (errors.name) {
      setErrors((current) => ({ ...current, name: undefined }));
    }
    clearMessages();
  };

  const handleDayChange = (weekday: Weekday, value: string) => {
    setDays((current) => ({ ...current, [weekday]: value }));
    if (errors[weekday]) {
      setErrors((current) => ({ ...current, [weekday]: undefined }));
    }
    clearMessages();
  };

  const handleActiveChange = (value: boolean) => {
    setActive(value);
    clearMessages();
  };

  const handleEdit = () => {
    setErrors({});
    clearMessages();
    setEditing(true);
  };

  const handleCancel = () => {
    if (saving) {
      return;
    }

    setName(baseline.name);
    setDays(cloneSplitDays(baseline.days));
    setActive(baseline.isActive);
    setErrors({});
    setFormMessage(null);
    setSavedMessage(null);
    setEditing(false);
  };

  const handleSave = async () => {
    if (saveDisabled) {
      return;
    }

    const nextErrors: SplitFormErrors = validateSplitDays(days);
    const nameError = validateSplitName(name);
    if (nameError) {
      nextErrors.name = nameError;
    }
    if (hasSplitErrors(nextErrors)) {
      setErrors(nextErrors);
      const firstInvalid = WEEKDAYS.find((weekday) => nextErrors[weekday]);
      setFormMessage(
        nameError ??
          (firstInvalid
            ? `Enter a label for ${formatWeekdayLabel(firstInvalid)}.`
            : "Enter a label for every day. Use Rest for rest days."),
      );
      setSavedMessage(null);
      return;
    }

    setSaving(true);
    setErrors({});
    setFormMessage(null);
    setSavedMessage(null);

    try {
      const updated = await onSave(split.id, {
        name: name.trim(),
        days: trimSplitDays(days),
        isActive: active,
      });
      const savedDays = cloneSplitDays(updated.days);
      setDays(savedDays);
      setName(updated.name);
      setBaseline({
        name: updated.name,
        days: cloneSplitDays(updated.days),
        isActive: updated.isActive,
      });
      setActive(updated.isActive);
      setSavedMessage("Changes saved.");
      setEditing(false);
      setSaving(false);
    } catch (error) {
      const failure = getSplitSaveFailure(error);
      setErrors(failure.fields);
      setFormMessage(
        failure.message ??
          (hasSplitErrors(failure.fields)
            ? "Check the highlighted fields and try again."
            : "Couldn't save your changes. Try again."),
      );
      setSaving(false);
      if (failure.stale) {
        onStale();
      }
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <View
        style={[
          styles.topBar,
          {
            paddingTop: Math.max(insets.top, 12),
            paddingLeft: Math.max(insets.left, gutter),
            paddingRight: Math.max(insets.right, gutter),
            backgroundColor: palette.bg,
            borderBottomColor: palette.ruleSoft,
          },
        ]}
      >
        <View style={styles.topBarInner}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to splits"
            onPress={onBack}
            hitSlop={4}
            style={({ pressed }) => [
              styles.backButton,
              Platform.OS === "web" ? styles.pointer : null,
              {
                backgroundColor: palette.card,
                borderColor: palette.cardBorder,
                opacity: pressed ? 0.62 : 1,
              },
            ]}
          >
            <Feather name="arrow-left" size={19} color={palette.ink} />
          </Pressable>

          <Text
            style={[styles.topBarLabel, { color: palette.inkMuted }]}
            maxFontSizeMultiplier={1.4}
            numberOfLines={1}
          >
            Split details
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={editing ? "Cancel editing" : "Edit split"}
            accessibilityState={{ disabled: saving }}
            disabled={saving}
            onPress={editing ? handleCancel : handleEdit}
            hitSlop={4}
            style={({ pressed }) => [
              styles.topBarAction,
              Platform.OS === "web" ? styles.pointer : null,
              {
                backgroundColor: palette.card,
                borderColor: palette.cardBorder,
                opacity: saving ? 0.4 : pressed ? 0.62 : 1,
              },
            ]}
          >
            <Feather
              name={editing ? "x" : "edit-2"}
              size={13}
              color={palette.ink}
            />
            <Text
              style={[styles.topBarActionLabel, { color: palette.ink }]}
              maxFontSizeMultiplier={1.4}
            >
              {editing ? "Cancel" : "Edit"}
            </Text>
          </Pressable>

          {(editing ? active : split.isActive) ? (
            <View style={[styles.badge, { backgroundColor: palette.ink }]}>
              <Text
                style={[styles.badgeLabel, { color: palette.bg }]}
                maxFontSizeMultiplier={1.4}
              >
                Active
              </Text>
            </View>
          ) : (
            <Text
              style={[styles.inactiveLabel, { color: palette.inkSubtle }]}
              maxFontSizeMultiplier={1.4}
            >
              Inactive
            </Text>
          )}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: space.xl,
            paddingBottom: Math.max(insets.bottom, 24) + space.xxl,
            paddingLeft: Math.max(insets.left, gutter),
            paddingRight: Math.max(insets.right, gutter),
          },
        ]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.inner}>
          <View style={styles.hero}>
            <Text
              style={[styles.eyebrow, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.4}
            >
              Weekly schedule
            </Text>
            <Text
              accessibilityRole="header"
              style={[
                styles.title,
                {
                  color: palette.ink,
                  fontSize: titleSize,
                  lineHeight: Math.round(titleSize * 1.05),
                },
              ]}
              maxFontSizeMultiplier={1.4}
            >
              {displayName}
            </Text>
            <Text
              style={[styles.heroSummary, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.4}
            >
              {summary}
            </Text>
          </View>

          <View
            style={[
              styles.section,
              {
                backgroundColor: palette.card,
                borderColor: palette.cardBorder,
                shadowColor: palette.shadow,
              },
            ]}
          >
            <TextField
              label="Split name"
              value={name}
              error={errors.name}
              onChangeText={handleNameChange}
              placeholder="Push Pull Legs"
              maxLength={60}
              autoCapitalize="words"
              editable={editing && !saving}
            />
          </View>

          <View
            style={[
              styles.section,
              {
                backgroundColor: palette.card,
                borderColor: active ? palette.ink : palette.cardBorder,
                shadowColor: palette.shadow,
              },
            ]}
          >
            <View style={styles.activeRow}>
              <View style={styles.activeText}>
                <Text
                  style={[styles.sectionTitle, { color: palette.ink }]}
                  maxFontSizeMultiplier={1.4}
                >
                  Active split
                </Text>
                <Text
                  style={[styles.hint, { color: palette.inkMuted }]}
                  maxFontSizeMultiplier={1.5}
                >
                  {
                    "Home shows today's session from the active split. Activating this one deactivates any other."
                  }
                </Text>
              </View>

              <AppSwitch
                value={active}
                onChange={handleActiveChange}
                accessibilityLabel="Active split"
                accessibilityHint="Activating this split deactivates any other active split"
                disabled={!editing || saving}
              />
            </View>
          </View>

          <View
            style={[
              styles.section,
              {
                backgroundColor: palette.card,
                borderColor: palette.cardBorder,
                shadowColor: palette.shadow,
              },
            ]}
          >
            <View style={styles.scheduleHeader}>
              <Text
                style={[styles.sectionTitle, { color: palette.ink }]}
                maxFontSizeMultiplier={1.4}
              >
                Weekly schedule
              </Text>
              <Text
                style={[styles.hint, { color: palette.inkMuted }]}
                maxFontSizeMultiplier={1.5}
              >
                Use Rest for days off. Labels are informational.
              </Text>
            </View>

            <SplitDayFields
              values={days}
              errors={errors}
              disabled={!editing || saving}
              onChange={handleDayChange}
            />
          </View>

          {formMessage ? (
            <Notice tone="error" message={formMessage} />
          ) : savedMessage ? (
            <Notice tone="info" message={savedMessage} />
          ) : null}

          {editing ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={saving ? "Saving changes" : "Save changes"}
              accessibilityState={{ disabled: saveDisabled, busy: saving }}
              disabled={saveDisabled}
              onPress={() => void handleSave()}
              style={({ pressed }) => [
                styles.saveButton,
                Platform.OS === "web" ? styles.pointer : null,
                {
                  backgroundColor: palette.ink,
                  shadowColor: palette.shadow,
                  opacity: saveDisabled ? 0.38 : pressed ? 0.8 : 1,
                  transform: [{ scale: pressed && !saveDisabled ? 0.985 : 1 }],
                },
              ]}
            >
              {saving ? (
                <ActivityIndicator size="small" color={palette.bg} />
              ) : (
                <Feather name="check" size={18} color={palette.bg} />
              )}
              <Text
                style={[styles.saveLabel, { color: palette.bg }]}
                maxFontSizeMultiplier={1.4}
              >
                {saving ? "Saving…" : "Save changes"}
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete split"
            disabled={saving}
            onPress={onDeletePress}
            style={({ pressed }) => [
              styles.deleteButton,
              Platform.OS === "web" ? styles.pointer : null,
              {
                borderColor: palette.danger,
                opacity: saving ? 0.4 : pressed ? 0.62 : 1,
              },
            ]}
          >
            <Feather name="trash-2" size={16} color={palette.danger} />
            <Text
              style={[styles.deleteLabel, { color: palette.danger }]}
              maxFontSizeMultiplier={1.4}
            >
              Delete split
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    borderBottomWidth: 1,
    paddingBottom: space.md,
  },
  topBarInner: {
    width: "100%",
    maxWidth: 820,
    alignSelf: "center",
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  topBarLabel: {
    flex: 1,
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 1.4,
    lineHeight: 16,
    textTransform: "uppercase",
  },
  topBarAction: {
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
  },
  topBarActionLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.1,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  badge: {
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  badgeLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 9.5,
    letterSpacing: 1.2,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  inactiveLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 9.5,
    letterSpacing: 1.2,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  content: {
    flexGrow: 1,
  },
  inner: {
    width: "100%",
    maxWidth: 820,
    alignSelf: "center",
    gap: space.lg,
  },
  hero: {
    marginBottom: space.xs,
  },
  eyebrow: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 1.5,
    lineHeight: 16,
    textTransform: "uppercase",
  },
  title: {
    fontFamily: fonts.display,
    letterSpacing: -1,
    marginTop: space.xs,
  },
  heroSummary: {
    fontFamily: fonts.bodyMedium,
    fontSize: 15,
    lineHeight: 21,
    marginTop: space.xs,
  },
  section: {
    gap: space.lg,
    padding: space.lg,
    borderWidth: 1,
    borderRadius: radius.lg,
    shadowOpacity: 0.07,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 7 },
    elevation: 2,
  },
  activeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },
  activeText: {
    flex: 1,
    minWidth: 0,
    gap: space.xs,
  },
  sectionTitle: {
    fontFamily: fonts.displaySemi,
    fontSize: 18,
    letterSpacing: -0.2,
    lineHeight: 23,
  },
  hint: {
    fontFamily: fonts.body,
    fontSize: 13.5,
    lineHeight: 19,
  },
  scheduleHeader: {
    gap: space.xs,
  },
  saveButton: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    paddingHorizontal: space.xl,
    borderRadius: radius.pill,
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  saveLabel: {
    fontFamily: fonts.displaySemi,
    fontSize: 16,
    letterSpacing: 0.1,
    lineHeight: 21,
  },
  deleteButton: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    paddingHorizontal: space.xl,
    borderWidth: 1.5,
    borderRadius: radius.pill,
  },
  deleteLabel: {
    fontFamily: fonts.displaySemi,
    fontSize: 15,
    letterSpacing: 0.1,
    lineHeight: 20,
  },
  pointer: {
    cursor: "pointer",
  },
});
