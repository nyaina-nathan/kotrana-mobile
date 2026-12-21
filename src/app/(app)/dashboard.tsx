import { useEffect, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Notice } from "@/components/notice";
import { ThemeToggle } from "@/components/theme-toggle";
import { Wordmark } from "@/components/wordmark";
import { useAuth } from "@/features/auth/auth-provider";
import { getSignOutFailure } from "@/features/auth/validation";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

function greetingForHour(hour: number): string {
  if (hour < 12) {
    return "Good morning,";
  }
  if (hour < 18) {
    return "Good afternoon,";
  }
  return "Good evening,";
}

function formatDate(date: Date): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      weekday: "long",
      day: "numeric",
      month: "long",
    })
      .format(date)
      .toUpperCase();
  } catch {
    return date.toDateString().toUpperCase();
  }
}

export default function DashboardScreen() {
  const { palette } = useTheme();
  const { user, signOut } = useAuth();
  const insets = useSafeAreaInsets();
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

  const now = new Date();
  const greeting = greetingForHour(now.getHours());
  const dateLine = formatDate(now);
  const displayName = user?.displayName.trim() || "there";
  const narrow = width < 380;
  const wide = width >= 900;
  const greetingSize = wide
    ? Math.min(96, Math.max(64, Math.round(width * 0.082)))
    : Math.min(48, Math.max(38, Math.round(width * 0.115)));
  const gutter = wide ? 48 : 20;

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
    <View style={[styles.root, { backgroundColor: palette.bg }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, 12),
            paddingBottom: Math.max(insets.bottom, 24) + space.xl,
            paddingLeft: Math.max(insets.left, gutter),
            paddingRight: Math.max(insets.right, gutter),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.inner}>
          <View style={styles.topBar}>
            <Wordmark color={palette.ink} compact={narrow} />

            <View style={styles.actions}>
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

          <View style={styles.hero}>
            <View style={styles.dateRow}>
              <View
                style={[styles.dateMark, { backgroundColor: palette.ink }]}
              />
              <Text
                style={[styles.dateText, { color: palette.inkMuted }]}
                maxFontSizeMultiplier={1.4}
              >
                {dateLine}
              </Text>
            </View>

            <Text
              accessibilityRole="header"
              style={[
                styles.greeting,
                {
                  color: palette.ink,
                  fontSize: greetingSize,
                  lineHeight: Math.round(greetingSize * 1.02),
                },
              ]}
              maxFontSizeMultiplier={1.4}
            >
              {greeting}
              {"\n"}
              {displayName}.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  inner: {
    flex: 1,
    width: "100%",
    maxWidth: 1180,
    alignSelf: "center",
  },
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
    marginTop: space.lg,
    maxWidth: 460,
  },
  hero: {
    flex: 1,
    justifyContent: "center",
    paddingVertical: space.xxxl,
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    marginBottom: space.xl,
  },
  dateMark: {
    width: 9,
    height: 9,
  },
  dateText: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 1.5,
    lineHeight: 16,
  },
  greeting: {
    fontFamily: fonts.display,
    letterSpacing: -1.2,
    maxWidth: 980,
  },
});
