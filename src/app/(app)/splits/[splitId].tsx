import Feather from "@expo/vector-icons/Feather";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DeleteSplitDialog } from "@/features/splits/delete-split-dialog";
import { SplitEditor } from "@/features/splits/split-editor";
import { useSplits } from "@/features/splits/use-splits";
import type { Split, UpdateSplitInput } from "@/lib/api";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

type StateTopBarProps = {
  onBack: () => void;
};

function StateTopBar({ onBack }: StateTopBarProps) {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const gutter = wide ? 48 : 20;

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
      </View>
    </View>
  );
}

type StateActionProps = {
  label: string;
  icon: "refresh-cw" | "arrow-left";
  onPress: () => void;
};

function StateAction({ label, icon, onPress }: StateActionProps) {
  const { palette } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.stateButton,
        Platform.OS === "web" ? styles.pointer : null,
        {
          borderColor: palette.rule,
          opacity: pressed ? 0.62 : 1,
        },
      ]}
    >
      <Feather name={icon} size={14} color={palette.ink} />
      <Text
        style={[styles.stateButtonLabel, { color: palette.ink }]}
        maxFontSizeMultiplier={1.4}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function SplitDetailScreen() {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ splitId?: string | string[] }>();
  const splitId = Array.isArray(params.splitId)
    ? (params.splitId[0] ?? "")
    : (params.splitId ?? "");

  const {
    splits,
    loading,
    error,
    retry,
    updateSplit,
    deleteSplit: removeSplit,
  } = useSplits();
  const [deleting, setDeleting] = useState(false);

  const leaveDetail = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/splits");
    }
  }, [router]);

  const handleSave = useCallback(
    (id: string, input: UpdateSplitInput) => updateSplit(id, input),
    [updateSplit],
  );

  const handleDeleteConfirm = useCallback(
    async (target: Split) => {
      await removeSplit(target.id);
      setDeleting(false);
      leaveDetail();
    },
    [leaveDetail, removeSplit],
  );

  const handleStale = useCallback(() => {
    void retry();
  }, [retry]);

  const split = splits?.find((item) => item.id === splitId) ?? null;
  let content;

  if (splits === null) {
    content = (
      <View style={styles.state}>
        {loading ? (
          <>
            <ActivityIndicator size="small" color={palette.ink} />
            <Text
              style={[styles.stateBody, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.5}
            >
              Loading split…
            </Text>
          </>
        ) : (
          <>
            <Feather name="alert-circle" size={24} color={palette.inkMuted} />
            <Text
              accessibilityRole="alert"
              style={[styles.stateBody, { color: palette.inkMuted }]}
              maxFontSizeMultiplier={1.5}
            >
              {error ?? "Couldn't load this split. Try again."}
            </Text>
            <StateAction
              label="Retry"
              icon="refresh-cw"
              onPress={() => void retry()}
            />
          </>
        )}
      </View>
    );
  } else if (split === null) {
    content = (
      <View style={styles.state}>
        <Feather name="calendar" size={24} color={palette.inkMuted} />
        <Text
          style={[styles.stateTitle, { color: palette.ink }]}
          maxFontSizeMultiplier={1.4}
        >
          Split not found
        </Text>
        <Text
          style={[styles.stateBody, { color: palette.inkMuted }]}
          maxFontSizeMultiplier={1.5}
        >
          This split may have been deleted, or the link is incorrect.
        </Text>
        <StateAction
          label="Back to splits"
          icon="arrow-left"
          onPress={() => router.replace("/splits")}
        />
      </View>
    );
  } else {
    content = (
      <SplitEditor
        key={split.id}
        split={split}
        onBack={leaveDetail}
        onSave={handleSave}
        onDeletePress={() => setDeleting(true)}
        onStale={handleStale}
      />
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      {split !== null ? (
        content
      ) : (
        <>
          <StateTopBar onBack={leaveDetail} />
          <View
            style={[
              styles.stateWrap,
              { paddingBottom: Math.max(insets.bottom, 24) },
            ]}
          >
            {content}
          </View>
        </>
      )}

      {split !== null ? (
        <DeleteSplitDialog
          key={`delete-${split.id}-${deleting ? "open" : "closed"}`}
          visible={deleting}
          split={split}
          onClose={() => setDeleting(false)}
          onConfirm={handleDeleteConfirm}
          onStale={handleStale}
        />
      ) : null}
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
  stateWrap: {
    flex: 1,
    width: "100%",
    maxWidth: 820,
    alignSelf: "center",
  },
  state: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: space.md,
    paddingHorizontal: space.xl,
    paddingVertical: space.xxxl,
  },
  stateTitle: {
    fontFamily: fonts.displaySemi,
    fontSize: 24,
    letterSpacing: -0.3,
    lineHeight: 29,
    textAlign: "center",
  },
  stateBody: {
    maxWidth: 340,
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  stateButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    borderWidth: 1.5,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
  },
  stateButtonLabel: {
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
