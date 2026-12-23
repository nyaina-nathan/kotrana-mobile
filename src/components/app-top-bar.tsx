import { useEffect, useRef, useState } from "react";
import {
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
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

export function AppTopBar() {
  const { palette } = useTheme();
  const { signOut } = useAuth();
  const { width } = useWindowDimensions();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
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
