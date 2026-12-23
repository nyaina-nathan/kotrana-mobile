import Feather from "@expo/vector-icons/Feather";
import {
  useEffect,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";

import { Notice } from "@/components/notice";
import { SettingsMenu, type MenuAnchor } from "@/components/settings-menu";
import { SyncIndicator } from "@/components/sync-indicator";
import { Wordmark } from "@/components/wordmark";
import { useAuth } from "@/features/auth/auth-provider";
import { getSignOutFailure } from "@/features/auth/validation";
import { SettingsDialog } from "@/features/settings/settings-dialog";
import { useTheme } from "@/theme/theme-provider";
import { radius, space } from "@/theme/tokens";

export function AppTopBar() {
  const { palette } = useTheme();
  const { signOut } = useAuth();
  const { width } = useWindowDimensions();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState<MenuAnchor | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const menuButton = useRef<ComponentRef<typeof Pressable>>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const openMenu = () => {
    const node = menuButton.current;
    if (!node) {
      setMenuOpen(true);
      return;
    }

    node.measureInWindow((x, y, anchorWidth, anchorHeight) => {
      setMenuAnchor({ x, y, width: anchorWidth, height: anchorHeight });
      setMenuOpen(true);
    });
  };

  const handleOpenSettings = () => {
    setMenuOpen(false);
    setSettingsOpen(true);
  };

  const handleSignOut = async () => {
    if (signingOut) {
      return;
    }

    setMenuOpen(false);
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
            ref={menuButton}
            accessibilityRole="button"
            accessibilityLabel="Open settings menu"
            accessibilityState={{ expanded: menuOpen }}
            onPress={openMenu}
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
        </View>
      </View>

      {signOutError ? (
        <View style={styles.errorWrap}>
          <Notice tone="error" message={signOutError} />
        </View>
      ) : null}

      <SettingsMenu
        visible={menuOpen}
        anchor={menuAnchor}
        signingOut={signingOut}
        onClose={() => setMenuOpen(false)}
        onOpenSettings={handleOpenSettings}
        onSignOut={() => void handleSignOut()}
      />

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
  errorWrap: {
    marginTop: space.md,
    maxWidth: 460,
  },
});
