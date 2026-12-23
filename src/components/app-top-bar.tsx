import Feather from "@expo/vector-icons/Feather";
import { useEffect, useRef, useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { Notice } from "@/components/notice";
import { SyncIndicator } from "@/components/sync-indicator";
import { ThemeToggle } from "@/components/theme-toggle";
import { Wordmark } from "@/components/wordmark";
import { useAuth } from "@/features/auth/auth-provider";
import { getSignOutFailure } from "@/features/auth/validation";
import { SettingsDialog } from "@/features/settings/settings-dialog";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

export function AppTopBar() {
  const { palette } = useTheme();
  const { signOut } = useAuth();
  const { width } = useWindowDimensions();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const handleSignOut = async () => {
    if (signingOut) {
      return;
    }

    setSigningOut(true);
    setSignOutError(null);
    try {
      await signOut();
    } catch (error) {
      if (mounted.current) {
        setSignOutError(getSignOutFailure(error));
        setSigningOut(false);
      }
    }
  };

  return (
    <View>
      <View style={styles.topBar}>

        <Wordmark color={palette.ink} compact={width < 380} />

        <View style={styles.actions}>
          <SyncIndicator />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open settings"
            onPress={() => setSettingsOpen(true)}
            style={({ pressed }) => [
              styles.iconButton,
              Platform.OS === "web" ? styles.pointer : null,
              {
                borderColor: palette.rule,
                opacity: pressed ? 0.62 : 1,
                transform: [{ scale: pressed ? 0.97 : 1 }],
              },
            ]}
          >
            <Feather name="sliders" size={15} color={palette.ink} />
          </Pressable>
          <ThemeToggle />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              signingOut ? "Signing out" : "Sign out of your account"
            }
            accessibilityState={{ disabled: signingOut, busy: signingOut }}
            disabled={signingOut}
            onPress={() => void handleSignOut()}
            style={({ pressed }) => [
              styles.signOutButton,
              {
                borderColor: palette.rule,
                opacity: signingOut ? 0.45 : pressed ? 0.62 : 1,
                transform: [{ scale: pressed ? 0.97 : 1 }],
              },
            ]}
          >
            <Text
              style={[styles.signOutLabel, { color: palette.ink }]}
              maxFontSizeMultiplier={1.4}
            >
              Sign out
            </Text>
          </Pressable>
        </View>
      </View>

      {signOutError ? (
        <View style={styles.errorWrap}>
          <Notice tone="error" message={signOutError} />
        </View>
      ) : null}

      {settingsOpen ? (
        <SettingsDialog
          visible
          onClose={() => setSettingsOpen(false)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.md,
    minHeight: 44,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
  },
  signOutButton: {
    minHeight: 44,
    paddingHorizontal: space.md,
    borderWidth: 1.5,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  iconButton: {
    width: 40,
    height: 40,
    borderWidth: 1.5,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  pointer: {
    cursor: "pointer",
  },
  signOutLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 1.1,
    lineHeight: 16,
    textTransform: "uppercase",
  },
  errorWrap: {
    marginTop: space.md,
    maxWidth: 460,
  },
});
