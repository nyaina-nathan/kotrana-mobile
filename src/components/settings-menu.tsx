import Feather from "@expo/vector-icons/Feather";
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { ThemeToggle } from "@/components/theme-toggle";
import { useTheme } from "@/theme/theme-provider";
import { fonts, radius, space } from "@/theme/tokens";

export type MenuAnchor = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type SettingsMenuProps = {
  visible: boolean;
  anchor: MenuAnchor | null;
  signingOut: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
  onSignOut: () => void;
};

const MENU_WIDTH = 248;
const SCREEN_MARGIN = 12;

export function SettingsMenu({
  visible,
  anchor,
  signingOut,
  onClose,
  onOpenSettings,
  onSignOut,
}: SettingsMenuProps) {
  const { palette } = useTheme();
  const { width } = useWindowDimensions();

  const top = anchor ? anchor.y + anchor.height + space.sm : SCREEN_MARGIN;
  const right = anchor
    ? Math.max(SCREEN_MARGIN, width - (anchor.x + anchor.width))
    : SCREEN_MARGIN;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessible={false}
        />
        <View
          accessibilityRole="menu"
          style={[
            styles.menu,
            {
              top,
              right,
              width: MENU_WIDTH,
              backgroundColor: palette.card,
              borderColor: palette.cardBorder,
              shadowColor: palette.shadow,
            },
          ]}
        >
          <Pressable
            accessibilityRole="menuitem"
            accessibilityLabel="Settings"
            onPress={onOpenSettings}
            style={({ pressed }) => [
              styles.row,
              Platform.OS === "web" ? styles.pointer : null,
              { opacity: pressed ? 0.62 : 1 },
            ]}
          >
            <Feather name="sliders" size={16} color={palette.ink} />
            <Text
              style={[styles.rowLabel, { color: palette.ink }]}
              maxFontSizeMultiplier={1.4}
            >
              Settings
            </Text>
          </Pressable>

          <View style={[styles.row, styles.themeRow]}>
            <View style={styles.rowLead}>
              <Feather
                name={palette.isDark ? "sun" : "moon"}
                size={16}
                color={palette.ink}
              />
              <Text
                style={[styles.rowLabel, { color: palette.ink }]}
                maxFontSizeMultiplier={1.4}
              >
                Theme
              </Text>
            </View>
            <ThemeToggle />
          </View>

          <View
            style={[styles.divider, { backgroundColor: palette.ruleSoft }]}
          />

          <Pressable
            accessibilityRole="menuitem"
            accessibilityLabel={
              signingOut ? "Signing out" : "Sign out of your account"
            }
            accessibilityState={{ disabled: signingOut, busy: signingOut }}
            disabled={signingOut}
            onPress={onSignOut}
            style={({ pressed }) => [
              styles.row,
              Platform.OS === "web" ? styles.pointer : null,
              { opacity: signingOut ? 0.45 : pressed ? 0.62 : 1 },
            ]}
          >
            <Feather name="log-out" size={16} color={palette.danger} />
            <Text
              style={[styles.rowLabel, { color: palette.danger }]}
              maxFontSizeMultiplier={1.4}
            >
              {signingOut ? "Signing out…" : "Sign out"}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },
  menu: {
    position: "absolute",
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: space.xs,
    shadowOpacity: 0.2,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    minHeight: 48,
    paddingHorizontal: space.md,
  },
  rowLead: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
  themeRow: {
    justifyContent: "space-between",
  },
  rowLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    letterSpacing: 1.1,
    lineHeight: 16,
    textTransform: "uppercase",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: space.xs,
  },
  pointer: {
    cursor: "pointer",
  },
});
