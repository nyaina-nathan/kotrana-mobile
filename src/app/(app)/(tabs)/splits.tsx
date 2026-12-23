import Feather from "@expo/vector-icons/Feather";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppTopBar } from "@/components/app-top-bar";
import { Notice } from "@/components/notice";
import { SplitCard } from "@/features/splits/split-card";
import { SplitCreateModal } from "@/features/splits/split-create-modal";
import { useSplits } from "@/features/splits/use-splits";
import type { CreateSplitInput, Split } from "@/lib/api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

function ListSeparator() {
  return <View style={styles.separator} />;
}

function LoadingState() {
  const { palette } = useTheme();

  return (
    <View style={styles.state}>
      <ActivityIndicator size="small" color={palette.ink} />
      <Text
        style={[styles.stateBody, { color: palette.inkMuted }]}
        maxFontSizeMultiplier={1.5}
      >
        Loading splits…
      </Text>
    </View>
  );
}

function LoadErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  const { palette } = useTheme();

  return (
    <View style={styles.state}>
      <Feather name="alert-circle" size={24} color={palette.inkMuted} />
      <Text
        accessibilityRole="alert"
        style={[styles.stateBody, { color: palette.inkMuted }]}
        maxFontSizeMultiplier={1.5}
      >
        {message}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Retry loading splits"
        onPress={onRetry}
        style={({ pressed }) => [
          styles.retryButton,
          Platform.OS === "web" ? styles.pointer : null,
          {
            borderColor: palette.rule,
            opacity: pressed ? 0.62 : 1,
          },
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
  );
}

function EmptyState() {
  const { palette } = useTheme();

  return (
    <View style={styles.state}>
      <Feather name="calendar" size={24} color={palette.inkMuted} />
      <Text
        style={[styles.stateTitle, { color: palette.ink }]}
        maxFontSizeMultiplier={1.4}
      >
        No splits yet
      </Text>
      <Text
        style={[styles.stateBody, { color: palette.inkMuted }]}
        maxFontSizeMultiplier={1.5}
      >
        Create a weekly split to plan your training days.
      </Text>
    </View>
  );
}

export default function SplitsScreen() {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const {
    splits,
    loading,
    error,
    refreshing,
    refresh,
    retry,
    createSplit,
  } = useSplits();

  const [creating, setCreating] = useState(false);

  const wide = width >= 900;
  const gutter = wide ? 48 : 20;
  const titleSize = wide
    ? 64
    : Math.min(52, Math.max(40, Math.round(width * 0.125)));
  const canCreate = splits !== null;
  const list = splits ?? [];

  const handleCreate = useCallback(
    async (input: CreateSplitInput) => {
      await createSplit(input);
    },
    [createSplit],
  );

  const openSplit = useCallback(
    (split: Split) => {
      router.push({
        pathname: "/splits/[splitId]",
        params: { splitId: split.id },
      });
    },
    [router],
  );

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <FlatList
        data={list}
        keyExtractor={(split) => split.id}
        renderItem={({ item }) => (
          <SplitCard split={item} onPress={openSplit} />
        )}
        ItemSeparatorComponent={ListSeparator}
        ListHeaderComponent={
          <View>
            <AppTopBar />

            <View style={styles.hero}>
              <View style={styles.titleRow}>
                <View style={styles.titleBlock}>
                  <Text
                    style={[styles.eyebrow, { color: palette.inkMuted }]}
                    maxFontSizeMultiplier={1.4}
                  >
                    04 / Splits
                  </Text>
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
                    Splits
                  </Text>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Create a new split"
                  accessibilityState={{ disabled: !canCreate }}
                  disabled={!canCreate}
                  onPress={() => setCreating(true)}
                  style={({ pressed }) => [
                    styles.createButton,
                    Platform.OS === "web" ? styles.pointer : null,
                    {
                      backgroundColor: palette.ink,
                      shadowColor: palette.shadow,
                      opacity: !canCreate ? 0.42 : pressed ? 0.8 : 1,
                      transform: [{ scale: pressed ? 0.97 : 1 }],
                    },
                  ]}
                >
                  <Feather name="plus" size={19} color={palette.bg} />
                  <Text
                    style={[styles.createLabel, { color: palette.bg }]}
                    maxFontSizeMultiplier={1.4}
                  >
                    New split
                  </Text>
                </Pressable>
              </View>
            </View>

            {error && splits !== null ? (
              <View style={styles.notice}>
                <Notice tone="error" message={error} />
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <LoadingState />
          ) : error ? (
            <LoadErrorState message={error} onRetry={() => void retry()} />
          ) : (
            <EmptyState />
          )
        }
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Math.max(insets.top, 12),
            paddingBottom: Math.max(insets.bottom, 24) + space.xl,
            paddingLeft: Math.max(insets.left, gutter),
            paddingRight: Math.max(insets.right, gutter),
          },
        ]}
        showsVerticalScrollIndicator={false}
        alwaysBounceVertical
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor={palette.ink}
            colors={[palette.ink]}
            progressBackgroundColor={palette.bg}
          />
        }
      />

      <SplitCreateModal
        key={creating ? "open" : "closed"}
        visible={creating}
        onClose={() => setCreating(false)}
        onCreate={handleCreate}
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
    marginBottom: space.xl,
  },
  titleRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: space.lg,
  },
  titleBlock: {
    flexShrink: 1,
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
    letterSpacing: -1.2,
    marginTop: space.xs,
  },
  createButton: {
    minHeight: 48,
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
  createLabel: {
    fontFamily: fonts.displaySemi,
    fontSize: 15,
    letterSpacing: 0.1,
    lineHeight: 20,
  },
  notice: {
    marginBottom: space.lg,
  },
  separator: {
    height: space.md,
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
  pointer: {
    cursor: "pointer",
  },
});
