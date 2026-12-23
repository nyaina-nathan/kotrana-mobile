import Feather from "@expo/vector-icons/Feather";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppDialog, DialogButton } from "@/components/app-dialog";
import { Notice } from "@/components/notice";
import { exerciseErrorMessage } from "@/features/library/errors";
import { ExerciseImage } from "@/features/library/exercise-image";
import {
  equipmentLabel,
  muscleLabel,
} from "@/features/library/options";
import { useUserExercises } from "@/features/library/use-user-exercises";
import type { Exercise, TrackingType } from "@/lib/api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

function ListSeparator() {
  return <View style={styles.separator} />;
}

function TrackingToggle({
  value,
  disabled,
  onChange,
}: {
  value: TrackingType;
  disabled: boolean;
  onChange: (value: TrackingType) => void;
}) {
  const { palette } = useTheme();
  return (
    <View
      style={[
        styles.trackingToggle,
        { borderColor: palette.ruleSoft, backgroundColor: palette.surface },
      ]}
    >
      {(["reps", "duration"] as const).map((option) => {
        const active = option === value;
        return (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityLabel={`Track by ${option}`}
            accessibilityState={{ selected: active, disabled }}
            disabled={disabled}
            onPress={() => {
              if (!active) {
                onChange(option);
              }
            }}
            style={({ pressed }) => [
              styles.trackingOption,
              Platform.OS === "web" ? styles.pointer : null,
              {
                backgroundColor: active ? palette.ink : "transparent",
                opacity: disabled ? 0.55 : pressed ? 0.7 : 1,
              },
            ]}
          >
            <Text
              style={[
                styles.trackingLabel,
                { color: active ? palette.bg : palette.inkMuted },
              ]}
              maxFontSizeMultiplier={1.4}
            >
              {option === "reps" ? "Reps" : "Duration"}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function MyExercisesScreen() {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const {
    exercises,
    loading,
    error,
    actionError,
    clearActionError,
    pendingKey,
    retry,
    removeExercise,
    setTrackingType,
  } = useUserExercises();
  const [removing, setRemoving] = useState<Exercise | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const gutter = width >= 900 ? 48 : 20;
  const list = exercises ?? [];

  const goBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/library");
    }
  }, [router]);

  const browse = useCallback(() => {
    router.replace("/library");
  }, [router]);

  const confirmRemove = useCallback(async () => {
    if (!removing) {
      return;
    }
    setRemoveError(null);
    try {
      await removeExercise(removing);
      setRemoving(null);
    } catch (caught) {
      setRemoveError(exerciseErrorMessage(caught));
    }
  }, [removeExercise, removing]);

  const header = (
    <View style={styles.header}>
      <Text
        style={[styles.eyebrow, { color: palette.inkMuted }]}
        maxFontSizeMultiplier={1.4}
      >
        Your shortlist
      </Text>
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: palette.ink }]}
        maxFontSizeMultiplier={1.4}
      >
        My exercises
      </Text>
      <Text
        style={[styles.subtitle, { color: palette.inkMuted }]}
        maxFontSizeMultiplier={1.5}
      >
        Only the exercises you added from the library appear here.
      </Text>
      {actionError ? (
        <View style={styles.notice}>
          <Notice tone="error" message={actionError} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss error"
            onPress={clearActionError}
            style={styles.dismiss}
          >
            <Text
              style={[styles.dismissLabel, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.4}
            >
              Dismiss
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );

  const empty = loading ? (
    <View style={styles.state}>
      <ActivityIndicator size="small" color={palette.ink} />
      <Text
        style={[styles.stateBody, { color: palette.inkMuted }]}
        maxFontSizeMultiplier={1.5}
      >
        Loading your exercises…
      </Text>
    </View>
  ) : error ? (
    <View style={styles.state}>
      <Feather name="alert-circle" size={24} color={palette.inkMuted} />
      <Text
        accessibilityRole="alert"
        style={[styles.stateBody, { color: palette.inkMuted }]}
        maxFontSizeMultiplier={1.5}
      >
        {error}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Retry loading your exercises"
        onPress={() => void retry()}
        style={({ pressed }) => [
          styles.pillButton,
          Platform.OS === "web" ? styles.pointer : null,
          { borderColor: palette.rule, opacity: pressed ? 0.62 : 1 },
        ]}
      >
        <Feather name="refresh-cw" size={13} color={palette.ink} />
        <Text
          style={[styles.pillLabel, { color: palette.ink }]}
          maxFontSizeMultiplier={1.4}
        >
          Retry
        </Text>
      </Pressable>
    </View>
  ) : (
    <View style={styles.state}>
      <Feather name="inbox" size={24} color={palette.inkMuted} />
      <Text
        style={[styles.stateTitle, { color: palette.ink }]}
        maxFontSizeMultiplier={1.4}
      >
        No exercises yet
      </Text>
      <Text
        style={[styles.stateBody, { color: palette.inkMuted }]}
        maxFontSizeMultiplier={1.5}
      >
        Browse the library and add the exercises you actually do.
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Browse the exercise library"
        onPress={browse}
        style={({ pressed }) => [
          styles.pillButton,
          styles.primaryPill,
          Platform.OS === "web" ? styles.pointer : null,
          {
            backgroundColor: palette.ink,
            borderColor: palette.ink,
            opacity: pressed ? 0.72 : 1,
          },
        ]}
      >
        <Text
          style={[styles.pillLabel, { color: palette.bg }]}
          maxFontSizeMultiplier={1.4}
        >
          Browse library
        </Text>
      </Pressable>
    </View>
  );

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
            accessibilityLabel="Back to exercise library"
            onPress={goBack}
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
          >
            My exercises
          </Text>
        </View>
      </View>

      <FlatList
        data={list}
        keyExtractor={(exercise) => exercise.id}
        renderItem={({ item }) => {
          const removedPending = pendingKey === `remove:${item.id}`;
          const trackingPending = pendingKey === `tracking:${item.id}`;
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
              <View style={styles.cardTop}>
                <ExerciseImage
                  uri={item.imageUrl}
                  accessibilityLabel={`${item.name} demonstration`}
                  style={styles.thumbnail}
                />
                <View style={styles.cardText}>
                  <Text
                    style={[styles.name, { color: palette.ink }]}
                    maxFontSizeMultiplier={1.4}
                    numberOfLines={2}
                  >
                    {item.name}
                  </Text>
                  <Text
                    style={[styles.meta, { color: palette.inkMuted }]}
                    maxFontSizeMultiplier={1.5}
                    numberOfLines={2}
                  >
                    {muscleLabel(item.primaryMuscles)} ·{" "}
                    {equipmentLabel(item.equipment)}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${item.name} from My exercises`}
                  accessibilityState={{
                    disabled: removedPending || trackingPending,
                    busy: removedPending,
                  }}
                  disabled={removedPending || trackingPending}
                  onPress={() => {
                    setRemoveError(null);
                    setRemoving(item);
                  }}
                  hitSlop={4}
                  style={({ pressed }) => [
                    styles.removeButton,
                    Platform.OS === "web" ? styles.pointer : null,
                    {
                      backgroundColor: palette.surface,
                      borderColor: palette.ruleSoft,
                      opacity: pressed ? 0.6 : 1,
                    },
                  ]}
                >
                  {removedPending ? (
                    <ActivityIndicator size="small" color={palette.danger} />
                  ) : (
                    <Feather name="trash-2" size={17} color={palette.danger} />
                  )}
                </Pressable>
              </View>

              <View style={styles.trackingRow}>
                <Text
                  style={[styles.trackingCaption, { color: palette.inkMuted }]}
                  maxFontSizeMultiplier={1.4}
                >
                  Track by
                </Text>
                <TrackingToggle
                  value={item.trackingType}
                  disabled={
                    removedPending ||
                    trackingPending ||
                    (pendingKey !== null && !trackingPending)
                  }
                  onChange={(value) => {
                    void setTrackingType(item, value).catch(() => undefined);
                  }}
                />
              </View>
            </View>
          );
        }}
        ItemSeparatorComponent={ListSeparator}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        contentContainerStyle={[
          styles.content,
          {
            paddingBottom: Math.max(insets.bottom, 24) + space.xl,
            paddingLeft: Math.max(insets.left, gutter),
            paddingRight: Math.max(insets.right, gutter),
          },
        ]}
        showsVerticalScrollIndicator={false}
      />

      <AppDialog
        visible={removing !== null}
        eyebrow="My exercises"
        title={removing ? `Remove ${removing.name}?` : "Remove exercise"}
        dismissible={pendingKey === null}
        onRequestClose={() => setRemoving(null)}
      >
        <Text
          style={[styles.dialogText, { color: palette.inkMuted }]}
          maxFontSizeMultiplier={1.5}
        >
          It will disappear from your logging list. Exercises in the library
          and your workout history are not deleted.
        </Text>
        {removeError ? <Notice tone="error" message={removeError} /> : null}
        <View style={styles.dialogActions}>
          <DialogButton
            label="Keep it"
            variant="secondary"
            disabled={pendingKey !== null}
            onPress={() => setRemoving(null)}
          />
          <DialogButton
            label="Remove"
            loadingLabel="Removing…"
            variant="danger"
            loading={pendingKey !== null}
            onPress={() => void confirmRemove()}
          />
        </View>
      </AppDialog>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    borderBottomWidth: 1,
  },
  topBarInner: {
    width: "100%",
    maxWidth: 820,
    alignSelf: "center",
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },
  backButton: {
    width: 44,
    height: 44,
    borderWidth: 1,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  topBarLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.2,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  content: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 820,
    alignSelf: "center",
  },
  header: {
    paddingTop: space.xl,
    paddingBottom: space.lg,
  },
  eyebrow: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.3,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 38,
    letterSpacing: -0.9,
    lineHeight: 42,
    marginTop: space.xs,
  },
  subtitle: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 20,
    marginTop: space.xs,
    maxWidth: 520,
  },
  notice: {
    marginTop: space.md,
    gap: space.xs,
  },
  dismiss: {
    alignSelf: "flex-start",
    paddingVertical: space.xs,
  },
  dismissLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.1,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  separator: {
    height: space.md,
  },
  card: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: space.md,
    gap: space.md,
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },
  thumbnail: {
    width: 68,
    height: 68,
    borderRadius: radius.md,
  },
  cardText: {
    flex: 1,
    minWidth: 0,
    gap: space.xs,
  },
  name: {
    fontFamily: fonts.displaySemi,
    fontSize: 17,
    letterSpacing: -0.25,
    lineHeight: 22,
  },
  meta: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12.5,
    lineHeight: 17,
  },
  removeButton: {
    width: 44,
    height: 44,
    borderWidth: 1,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  trackingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.md,
  },
  trackingCaption: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.1,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  trackingToggle: {
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: radius.pill,
    padding: 3,
  },
  trackingOption: {
    minHeight: 34,
    minWidth: 76,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
  },
  trackingLabel: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12.5,
    lineHeight: 17,
  },
  state: {
    minHeight: 260,
    alignItems: "center",
    justifyContent: "center",
    gap: space.md,
    paddingVertical: space.xxxl,
    paddingHorizontal: space.xl,
  },
  stateTitle: {
    fontFamily: fonts.displaySemi,
    fontSize: 20,
    letterSpacing: -0.2,
    lineHeight: 25,
    textAlign: "center",
  },
  stateBody: {
    maxWidth: 340,
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  pillButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    borderWidth: 1.5,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
  },
  primaryPill: {
    paddingHorizontal: space.xl,
  },
  pillLabel: {
    fontFamily: fonts.displaySemi,
    fontSize: 14,
    lineHeight: 19,
  },
  dialogText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 20,
  },
  dialogActions: {
    flexDirection: "row",
    gap: space.sm,
  },
  pointer: {
    cursor: "pointer",
  },
});
