import Feather from "@expo/vector-icons/Feather";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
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

import { Notice } from "@/components/notice";
import { exerciseErrorMessage } from "@/features/library/errors";
import { ExerciseImage } from "@/features/library/exercise-image";
import {
  equipmentLabel,
  muscleLabel,
  titleCase,
} from "@/features/library/options";
import { useUserExercises } from "@/features/library/use-user-exercises";
import { useLocalData } from "@/lib/data/use-local-data";
import {
  getLibraryExercise,
  isNotFoundError,
  type LibraryExerciseDetail,
} from "@/lib/library-api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

function DetailTopBar({
  onBack,
  onRetry,
  showRetry,
}: {
  onBack: () => void;
  onRetry: () => void;
  showRetry: boolean;
}) {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const gutter = width >= 900 ? 48 : 20;

  return (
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
          Exercise details
        </Text>
        {showRetry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retry loading exercise"
            onPress={onRetry}
            style={({ pressed }) => [
              styles.retryButton,
              Platform.OS === "web" ? styles.pointer : null,
              { borderColor: palette.rule, opacity: pressed ? 0.62 : 1 },
            ]}
          >
            <Feather name="refresh-cw" size={13} color={palette.ink} />
            <Text
              style={[styles.retryLabel, { color: palette.ink }]}
              maxFontSizeMultiplier={1.4}
            >
              Retry
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function MetaItem({ label, value }: { label: string; value: string }) {
  const { palette } = useTheme();
  return (
    <View
      style={[
        styles.metaItem,
        { backgroundColor: palette.surface, borderColor: palette.ruleSoft },
      ]}
    >
      <Text
        style={[styles.metaLabel, { color: palette.inkMuted }]}
        maxFontSizeMultiplier={1.4}
      >
        {label}
      </Text>
      <Text
        style={[styles.metaValue, { color: palette.ink }]}
        maxFontSizeMultiplier={1.5}
      >
        {value}
      </Text>
    </View>
  );
}

export default function ExerciseDetailScreen() {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const params = useLocalSearchParams<{ exerciseId?: string | string[] }>();
  const exerciseId = Array.isArray(params.exerciseId)
    ? (params.exerciseId[0] ?? "")
    : (params.exerciseId ?? "");

  const { data, loading, error, reload } = useLocalData(
    async (): Promise<{
      detail: LibraryExerciseDetail | null;
      notFound: boolean;
    }> => {
      if (!exerciseId) {
        return { detail: null, notFound: true };
      }
      try {
        return { detail: await getLibraryExercise(exerciseId), notFound: false };
      } catch (caught) {
        if (isNotFoundError(caught)) {
          return { detail: null, notFound: true };
        }
        throw caught;
      }
    },
    [exerciseId],
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const detail = data?.detail ?? null;
  const errorMessage =
    error ?? (data?.notFound ? "Exercise not found." : null);

  const { exercises, loading: userLoading, pendingKey, addExercise, removeExercise } =
    useUserExercises();
  const addedExercise =
    exercises?.find((exercise) => exercise.libraryExerciseId === exerciseId) ??
    null;
  const pending =
    pendingKey === `add:${exerciseId}` ||
    (addedExercise !== null && pendingKey === `remove:${addedExercise.id}`);

  const leaveDetail = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/library");
    }
  }, [router]);

  const handleToggle = useCallback(() => {
    setActionError(null);
    const action = addedExercise
      ? removeExercise(addedExercise)
      : addExercise(exerciseId);
    void action.catch((caught: unknown) => {
      setActionError(exerciseErrorMessage(caught));
    });
  }, [addedExercise, addExercise, exerciseId, removeExercise]);

  const wide = width >= 900;
  const gutter = wide ? 48 : 20;

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <DetailTopBar
        onBack={leaveDetail}
        onRetry={() => void reload()}
        showRetry={!loading && errorMessage !== null}
      />

      {loading ? (
        <View style={styles.state}>
          <ActivityIndicator size="small" color={palette.ink} />
          <Text
            style={[styles.stateBody, { color: palette.inkMuted }]}
            maxFontSizeMultiplier={1.5}
          >
            Loading exercise…
          </Text>
        </View>
      ) : errorMessage || !detail ? (
        <View style={styles.state}>
          <Feather name="alert-circle" size={24} color={palette.inkMuted} />
          <Text
            accessibilityRole="alert"
            style={[styles.stateBody, { color: palette.inkMuted }]}
            maxFontSizeMultiplier={1.5}
          >
            {errorMessage}
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              paddingLeft: Math.max(insets.left, gutter),
              paddingRight: Math.max(insets.right, gutter),
              paddingBottom: Math.max(insets.bottom, 24) + space.xxl,
            },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <ExerciseImage
            uri={detail.imageUrl}
            accessibilityLabel={`${detail.name} demonstration`}
            style={styles.heroImage}
            iconSize={44}
          />

          <View style={styles.titleBlock}>
            <Text
              style={[styles.eyebrow, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.4}
            >
              {muscleLabel(detail.primaryMuscles)} · {equipmentLabel(detail.equipment)}
            </Text>
            <Text
              accessibilityRole="header"
              style={[styles.title, { color: palette.ink }]}
              maxFontSizeMultiplier={1.4}
            >
              {detail.name}
            </Text>
          </View>

          {actionError ? (
            <View style={styles.notice}>
              <Notice tone="error" message={actionError} />
            </View>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              addedExercise
                ? `Remove ${detail.name} from My exercises`
                : `Add ${detail.name} to My exercises`
            }
            accessibilityState={{
              disabled: pending || userLoading,
              busy: pending,
            }}
            disabled={pending || userLoading}
            onPress={handleToggle}
            style={({ pressed }) => [
              styles.primaryAction,
              Platform.OS === "web" ? styles.pointer : null,
              {
                backgroundColor: addedExercise ? palette.surface : palette.ink,
                borderColor: addedExercise ? palette.rule : palette.ink,
                opacity: pending || userLoading ? 0.55 : pressed ? 0.75 : 1,
              },
            ]}
          >
            {pending || userLoading ? (
              <ActivityIndicator
                size="small"
                color={addedExercise ? palette.ink : palette.bg}
              />
            ) : (
              <Feather
                name={addedExercise ? "x" : "plus"}
                size={18}
                color={addedExercise ? palette.ink : palette.bg}
              />
            )}
            <Text
              style={[
                styles.primaryActionLabel,
                { color: addedExercise ? palette.ink : palette.bg },
              ]}
              maxFontSizeMultiplier={1.4}
            >
              {addedExercise ? "Remove from My exercises" : "Add to My exercises"}
            </Text>
          </Pressable>

          <View style={styles.metaGrid}>
            <MetaItem label="Equipment" value={equipmentLabel(detail.equipment)} />
            <MetaItem
              label="Level"
              value={detail.level ? titleCase(detail.level) : "Not specified"}
            />
            <MetaItem
              label="Category"
              value={detail.category ? titleCase(detail.category) : "Not specified"}
            />
            <MetaItem
              label="Mechanic"
              value={detail.mechanic ? titleCase(detail.mechanic) : "Not specified"}
            />
          </View>

          {detail.primaryMuscles.length > 0 || detail.secondaryMuscles.length > 0 ? (
            <View style={styles.muscles}>
              {detail.primaryMuscles.length > 0 ? (
                <Text
                  style={[styles.muscleText, { color: palette.inkMuted }]}
                  maxFontSizeMultiplier={1.5}
                >
                  <Text style={{ color: palette.ink }}>Primary: </Text>
                  {detail.primaryMuscles.map(titleCase).join(", ")}
                </Text>
              ) : null}
              {detail.secondaryMuscles.length > 0 ? (
                <Text
                  style={[styles.muscleText, { color: palette.inkMuted }]}
                  maxFontSizeMultiplier={1.5}
                >
                  <Text style={{ color: palette.ink }}>Secondary: </Text>
                  {detail.secondaryMuscles.map(titleCase).join(", ")}
                </Text>
              ) : null}
            </View>
          ) : null}

          <View style={styles.instructions}>
            <Text
              style={[styles.sectionLabel, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.4}
            >
              Instructions
            </Text>
            {detail.instructions.length === 0 ? (
              <Text
                style={[styles.stepText, { color: palette.inkMuted }]}
                maxFontSizeMultiplier={1.5}
              >
                No instructions are available for this exercise.
              </Text>
            ) : (
              detail.instructions.map((instruction, index) => (
                <View key={`${index}-${instruction}`} style={styles.step}>
                  <View
                    style={[
                      styles.stepNumber,
                      { backgroundColor: palette.ink },
                    ]}
                  >
                    <Text
                      style={[styles.stepNumberText, { color: palette.bg }]}
                      maxFontSizeMultiplier={1.4}
                    >
                      {index + 1}
                    </Text>
                  </View>
                  <Text
                    style={[styles.stepText, { color: palette.ink }]}
                    maxFontSizeMultiplier={1.5}
                  >
                    {instruction}
                  </Text>
                </View>
              ))
            )}
          </View>
        </ScrollView>
      )}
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
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.2,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  retryButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    borderWidth: 1.5,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
  },
  retryLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.1,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  content: {
    width: "100%",
    maxWidth: 820,
    alignSelf: "center",
    paddingTop: space.xl,
  },
  heroImage: {
    width: "100%",
    aspectRatio: 4 / 3,
    maxHeight: 440,
    borderRadius: radius.lg,
  },
  titleBlock: {
    marginTop: space.xl,
    gap: space.xs,
  },
  eyebrow: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.2,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 36,
    letterSpacing: -0.8,
    lineHeight: 40,
  },
  notice: {
    marginTop: space.lg,
  },
  primaryAction: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    borderWidth: 1.5,
    borderRadius: radius.pill,
    paddingHorizontal: space.xl,
    marginTop: space.xl,
  },
  primaryActionLabel: {
    fontFamily: fonts.displaySemi,
    fontSize: 15,
    letterSpacing: 0.1,
    lineHeight: 20,
  },
  metaGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space.sm,
    marginTop: space.xl,
  },
  metaItem: {
    flexGrow: 1,
    flexBasis: 140,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    gap: 2,
  },
  metaLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 9,
    letterSpacing: 1.1,
    lineHeight: 13,
    textTransform: "uppercase",
  },
  metaValue: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 19,
  },
  muscles: {
    gap: space.xs,
    marginTop: space.lg,
  },
  muscleText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13.5,
    lineHeight: 19,
  },
  instructions: {
    marginTop: space.xxl,
    gap: space.md,
  },
  sectionLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.3,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  step: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space.md,
  },
  stepNumber: {
    width: 26,
    height: 26,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  stepNumberText: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    lineHeight: 14,
  },
  stepText: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 24,
  },
  state: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: space.md,
    padding: space.xl,
  },
  stateBody: {
    maxWidth: 340,
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  pointer: {
    cursor: "pointer",
  },
});
