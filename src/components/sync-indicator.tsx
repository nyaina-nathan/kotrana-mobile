import Feather from "@expo/vector-icons/Feather";
import { Platform, StyleSheet, Text, View } from "react-native";

import { useSyncState } from "@/lib/sync/sync-state";
import { useTheme } from "@/theme/theme-provider";
import { fonts } from "@/theme/tokens";

function describeSyncLabel(
  status: ReturnType<typeof useSyncState>["status"],
  pending: number,
): { label: string; icon: "cloud" | "cloud-off" | "refresh-cw" | "alert-circle"; show: boolean } {
  if (status === "needs-reauth") {
    return { label: "Sign in to sync", icon: "alert-circle", show: true };
  }
  if (status === "syncing") {
    return { label: "Syncing…", icon: "refresh-cw", show: true };
  }
  if (status === "offline") {
    return {
      label: pending > 0 ? `Offline · ${pending} pending` : "Offline",
      icon: "cloud-off",
      show: true,
    };
  }
  if (status === "error") {
    return {
      label: pending > 0 ? `Sync paused · ${pending} pending` : "Sync paused",
      icon: "alert-circle",
      show: true,
    };
  }
  if (pending > 0) {
    return { label: `${pending} pending`, icon: "cloud", show: true };
  }
  return { label: "", icon: "cloud", show: false };
}

export function SyncIndicator() {
  const { palette } = useTheme();
  const { status, pending } = useSyncState();

  if (Platform.OS === "web") {
    return null;
  }

  const { label, icon, show } = describeSyncLabel(status, pending);
  if (!show) {
    return null;
  }

  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={`Sync status: ${label}`}
      style={styles.row}
    >
      <Feather name={icon} size={12} color={palette.inkMuted} />
      <Text
        style={[styles.label, { color: palette.inkMuted }]}
        maxFontSizeMultiplier={1.4}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    maxWidth: 150,
  },
  label: {
    fontFamily: fonts.monoMedium,
    fontSize: 9,
    letterSpacing: 0.8,
    lineHeight: 12,
    textTransform: "uppercase",
  },
});
