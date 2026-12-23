import Feather from "@expo/vector-icons/Feather";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppTopBar } from "@/components/app-top-bar";
import { Notice } from "@/components/notice";
import { TextField } from "@/components/text-field";
import { LibraryExerciseCard } from "@/features/library/library-exercise-card";
import { LibraryFilterDialog } from "@/features/library/library-filter-dialog";
import { exerciseErrorMessage } from "@/features/library/errors";
import {
  EQUIPMENT_OPTIONS,
  MUSCLE_OPTIONS,
  QUICK_EQUIPMENT,
  titleCase,
} from "@/features/library/options";
import { useLibraryExercises } from "@/features/library/use-library-exercises";
import { useUserExercises } from "@/features/library/use-user-exercises";
import type { LibraryExerciseSummary } from "@/lib/library-api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

type FilterKind = "muscle" | "equipment" | null;

const SEARCH_DEBOUNCE_MS = 350;

function ListSeparator() {
  return <View style={styles.separator} />;
}

function Chip({
  label,
  active,
  onPress,
  accessibilityLabel,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
}) {
  const { palette } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        Platform.OS === "web" ? styles.pointer : null,
        {
          backgroundColor: active ? palette.ink : palette.surface,
          borderColor: active ? palette.ink : palette.ruleSoft,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      <Text
        style={[styles.chipLabel, { color: active ? palette.bg : palette.ink }]}
        maxFontSizeMultiplier={1.4}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function LibraryScreen() {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const listRef = useRef<FlatList<LibraryExerciseSummary>>(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [muscle, setMuscle] = useState<string | null>(null);
  const [equipment, setEquipment] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [filterDialog, setFilterDialog] = useState<FilterKind>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { result, loading, error, retry } = useLibraryExercises({
    search,
    muscle: muscle ?? undefined,
    equipment,
    page,
  });
  const {
    exercises,
    pendingKey,
    addExercise,
    actionError: userActionError,
  } = useUserExercises();

  const addedIds = useMemo(
    () => new Set((exercises ?? []).map((exercise) => exercise.libraryExerciseId)),
    [exercises],
  );

  const wide = width >= 900;
  const gutter = wide ? 48 : 20;
  const titleSize = wide
    ? 64
    : Math.min(52, Math.max(40, Math.round(width * 0.125)));
  const activeFilterCount =
    (muscle ? 1 : 0) + (equipment.length > 0 ? 1 : 0);
  const hasFilters = searchInput.trim().length > 0 || activeFilterCount > 0;
  const currentPage = result?.page ?? page;
  const totalPages = result?.totalPages ?? 1;

  const resetAndSetPage = useCallback((next: number) => {
    setPage(next);
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, []);

  const clearFilters = useCallback(() => {
    setSearchInput("");
    setMuscle(null);
    setEquipment([]);
    setPage(1);
    setFilterDialog(null);
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, []);

  const toggleQuickEquipment = useCallback((value: string) => {
    setEquipment((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    );
    setPage(1);
  }, []);

  const toggleDialogOption = useCallback(
    (option: string) => {
      if (filterDialog === "muscle") {
        setMuscle((current) => (current === option ? null : option));
      } else if (filterDialog === "equipment") {
        setEquipment((current) =>
          current.includes(option)
            ? current.filter((item) => item !== option)
            : [...current, option],
        );
      }
      setPage(1);
    },
    [filterDialog],
  );

  const openExercise = useCallback(
    (exercise: LibraryExerciseSummary) => {
      router.push({
        pathname: "/exercise/[exerciseId]",
        params: { exerciseId: exercise.id },
      });
    },
    [router],
  );

  const handleAdd = useCallback(
    (exercise: LibraryExerciseSummary) => {
      setActionError(null);
      void addExercise(exercise.id).catch((caught: unknown) => {
        const message = exerciseErrorMessage(caught);
        if (!message.toLowerCase().includes("already")) {
          setActionError(message);
        }
      });
    },
    [addExercise],
  );

  const handlePage = useCallback(
    (next: number) => {
      resetAndSetPage(Math.min(Math.max(1, next), totalPages));
    },
    [resetAndSetPage, totalPages],
  );

  const visibleError = actionError ?? userActionError;

  const header = (
    <View>
      <AppTopBar />

      <View style={styles.hero}>
        <Text
          style={[styles.eyebrow, { color: palette.inkMuted }]}
          maxFontSizeMultiplier={1.4}
        >
          03 / Library
        </Text>
        <View style={styles.titleRow}>
          <Text
            accessibilityRole="header"
            style={[
              styles.title,
              {
                color: palette.ink,
                fontSize: titleSize,
                lineHeight: Math.round(titleSize * 1.02),
              },
            ]}
            maxFontSizeMultiplier={1.4}
          >
            Exercises
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`My exercises${exercises ? `, ${exercises.length} added` : ""}`}
            onPress={() => router.push("/my-exercises")}
            style={({ pressed }) => [
              styles.myExercisesButton,
              Platform.OS === "web" ? styles.pointer : null,
              {
                backgroundColor: palette.ink,
                opacity: pressed ? 0.74 : 1,
              },
            ]}
          >
            <Feather name="check-square" size={16} color={palette.bg} />
            <Text
              style={[styles.myExercisesLabel, { color: palette.bg }]}
              maxFontSizeMultiplier={1.4}
            >
              My exercises{exercises ? ` (${exercises.length})` : ""}
            </Text>
          </Pressable>
        </View>
        <Text
          style={[styles.subtitle, { color: palette.inkMuted }]}
          maxFontSizeMultiplier={1.5}
        >
          Browse the full library and add the exercises you actually do.
        </Text>
      </View>

      <View style={styles.searchWrap}>
        <TextField
          label="Search by name"
          placeholder="e.g. bench press"
          value={searchInput}
          onChangeText={setSearchInput}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
        style={styles.chipsScroll}
      >
        {QUICK_EQUIPMENT.map((item) => (
          <Chip
            key={item}
            label={titleCase(item)}
            active={equipment.includes(item)}
            onPress={() => toggleQuickEquipment(item)}
            accessibilityLabel={`${equipment.includes(item) ? "Remove" : "Add"} ${item} filter`}
          />
        ))}
        <Chip
          label={muscle ? titleCase(muscle) : "Muscle"}
          active={muscle !== null}
          onPress={() => setFilterDialog("muscle")}
          accessibilityLabel={`Filter by muscle${muscle ? `: ${muscle}` : ""}`}
        />
        <Chip
          label={
            equipment.length > 0
              ? `Equipment (${equipment.length})`
              : "Equipment"
          }
          active={equipment.length > 0}
          onPress={() => setFilterDialog("equipment")}
          accessibilityLabel={`Filter by equipment${equipment.length > 0 ? `: ${equipment.join(", ")}` : ""}`}
        />
        {hasFilters ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear all filters"
            onPress={clearFilters}
            style={({ pressed }) => [
              styles.clearButton,
              Platform.OS === "web" ? styles.pointer : null,
              { opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <Feather name="x" size={14} color={palette.inkMuted} />
            <Text
              style={[styles.clearLabel, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.4}
            >
              Clear
            </Text>
          </Pressable>
        ) : null}
      </ScrollView>

      <View style={styles.resultRow}>
        {loading && result ? (
          <ActivityIndicator size="small" color={palette.ink} />
        ) : null}
        <Text
          style={[styles.resultText, { color: palette.inkMuted }]}
          maxFontSizeMultiplier={1.5}
        >
          {result
            ? `${result.total} exercise${result.total === 1 ? "" : "s"} · Page ${currentPage} of ${totalPages}`
            : "Loading library…"}
        </Text>
      </View>

      {visibleError ? (
        <View style={styles.notice}>
          <Notice tone="error" message={visibleError} />
        </View>
      ) : null}
      {error && result ? (
        <View style={styles.notice}>
          <Notice tone="error" message={error} />
        </View>
      ) : null}
    </View>
  );

  const emptyState = loading ? (
    <View style={styles.state}>
      <ActivityIndicator size="small" color={palette.ink} />
      <Text
        style={[styles.stateBody, { color: palette.inkMuted }]}
        maxFontSizeMultiplier={1.5}
      >
        Loading exercises…
      </Text>
    </View>
  ) : error && !result ? (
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
        accessibilityLabel="Retry loading exercises"
        onPress={() => void retry()}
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
    </View>
  ) : (
    <View style={styles.state}>
      <Feather name="search" size={24} color={palette.inkMuted} />
      <Text
        style={[styles.stateTitle, { color: palette.ink }]}
        maxFontSizeMultiplier={1.4}
      >
        No matching exercises
      </Text>
      <Text
        style={[styles.stateBody, { color: palette.inkMuted }]}
        maxFontSizeMultiplier={1.5}
      >
        Try a different search or clear one of the filters.
      </Text>
      {hasFilters ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear all filters"
          onPress={clearFilters}
          style={({ pressed }) => [
            styles.retryButton,
            Platform.OS === "web" ? styles.pointer : null,
            { borderColor: palette.rule, opacity: pressed ? 0.62 : 1 },
          ]}
        >
          <Feather name="x" size={13} color={palette.ink} />
          <Text
            style={[styles.retryLabel, { color: palette.ink }]}
            maxFontSizeMultiplier={1.4}
          >
            Clear filters
          </Text>
        </Pressable>
      ) : null}
    </View>
  );

  const footer =
    result && result.data.length > 0 ? (
      <View style={styles.pagination}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous page"
          accessibilityState={{ disabled: currentPage <= 1 || loading }}
          disabled={currentPage <= 1 || loading}
          onPress={() => handlePage(currentPage - 1)}
          style={({ pressed }) => [
            styles.pageButton,
            Platform.OS === "web" ? styles.pointer : null,
            {
              borderColor: palette.rule,
              opacity: currentPage <= 1 ? 0.36 : pressed ? 0.65 : 1,
            },
          ]}
        >
          <Feather name="chevron-left" size={18} color={palette.ink} />
          <Text
            style={[styles.pageLabel, { color: palette.ink }]}
            maxFontSizeMultiplier={1.4}
          >
            Previous
          </Text>
        </Pressable>
        <Text
          style={[styles.pageCount, { color: palette.inkMuted }]}
          maxFontSizeMultiplier={1.4}
        >
          {currentPage} / {totalPages}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next page"
          accessibilityState={{
            disabled: currentPage >= totalPages || loading,
          }}
          disabled={currentPage >= totalPages || loading}
          onPress={() => handlePage(currentPage + 1)}
          style={({ pressed }) => [
            styles.pageButton,
            Platform.OS === "web" ? styles.pointer : null,
            {
              borderColor: palette.rule,
              opacity: currentPage >= totalPages ? 0.36 : pressed ? 0.65 : 1,
            },
          ]}
        >
          <Text
            style={[styles.pageLabel, { color: palette.ink }]}
            maxFontSizeMultiplier={1.4}
          >
            Next
          </Text>
          <Feather name="chevron-right" size={18} color={palette.ink} />
        </Pressable>
      </View>
    ) : (
      <View style={styles.footerSpace} />
    );

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <FlatList
        ref={listRef}
        data={result?.data ?? []}
        keyExtractor={(exercise) => exercise.id}
        renderItem={({ item }) => (
          <LibraryExerciseCard
            exercise={item}
            added={addedIds.has(item.id)}
            adding={pendingKey === `add:${item.id}`}
            onOpen={openExercise}
            onAdd={handleAdd}
          />
        )}
        ItemSeparatorComponent={ListSeparator}
        ListHeaderComponent={header}
        ListEmptyComponent={emptyState}
        ListFooterComponent={footer}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, 12),
            paddingBottom: Math.max(insets.bottom, 24) + space.xl,
            paddingLeft: Math.max(insets.left, gutter),
            paddingRight: Math.max(insets.right, gutter),
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />

      <LibraryFilterDialog
        visible={filterDialog === "muscle"}
        title="Primary muscle"
        options={MUSCLE_OPTIONS}
        selected={muscle ? [muscle] : []}
        onToggle={toggleDialogOption}
        onClear={() => {
          setMuscle(null);
          setPage(1);
        }}
        onClose={() => setFilterDialog(null)}
      />
      <LibraryFilterDialog
        visible={filterDialog === "equipment"}
        title="Equipment"
        options={EQUIPMENT_OPTIONS}
        selected={equipment}
        onToggle={toggleDialogOption}
        onClear={() => {
          setEquipment([]);
          setPage(1);
        }}
        onClose={() => setFilterDialog(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 820,
    alignSelf: "center",
  },
  hero: {
    marginTop: space.xxl,
    marginBottom: space.lg,
  },
  eyebrow: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 1.5,
    lineHeight: 16,
    textTransform: "uppercase",
  },
  titleRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: space.md,
    marginTop: space.xs,
  },
  title: {
    fontFamily: fonts.display,
    letterSpacing: -1.2,
  },
  subtitle: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 20,
    marginTop: space.sm,
    maxWidth: 520,
  },
  myExercisesButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
  },
  myExercisesLabel: {
    fontFamily: fonts.displaySemi,
    fontSize: 13,
    lineHeight: 18,
  },
  searchWrap: {
    marginBottom: space.sm,
  },
  chipsScroll: {
    marginHorizontal: -20,
  },
  chipsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingHorizontal: 20,
    paddingVertical: space.sm,
  },
  chip: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
  },
  chipLabel: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    lineHeight: 18,
  },
  clearButton: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: space.sm,
  },
  clearLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.1,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  resultRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    minHeight: 24,
    marginTop: space.xs,
    marginBottom: space.md,
  },
  resultText: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.1,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  notice: {
    marginBottom: space.md,
  },
  separator: {
    height: space.md,
  },
  state: {
    minHeight: 240,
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
  retryButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    borderWidth: 1.5,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
  },
  retryLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.1,
    lineHeight: 14,
    textTransform: "uppercase",
  },
  pagination: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.md,
    paddingTop: space.xl,
  },
  pageButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1.5,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
  },
  pageLabel: {
    fontFamily: fonts.displaySemi,
    fontSize: 13,
    lineHeight: 18,
  },
  pageCount: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 1.1,
    lineHeight: 14,
  },
  footerSpace: {
    height: space.xl,
  },
  pointer: {
    cursor: "pointer",
  },
});
