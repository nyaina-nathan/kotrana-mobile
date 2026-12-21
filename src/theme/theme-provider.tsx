import AsyncStorage from "@react-native-async-storage/async-storage";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Appearance, Platform } from "react-native";

import {
  palettes,
  type Palette,
  type ThemeName,
} from "@/theme/tokens";

const THEME_STORAGE_KEY = "kotrana.theme";

type ThemeContextValue = {
  theme: ThemeName;
  palette: Palette;
  isDark: boolean;
  ready: boolean;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function isThemeName(value: string | null): value is ThemeName {
  return value === "light" || value === "dark";
}

function applyDocumentTheme(palette: Palette) {
  if (Platform.OS !== "web" || typeof document === "undefined") {
    return;
  }

  document.documentElement.style.colorScheme = palette.name;
  document.documentElement.style.backgroundColor = palette.bg;
  document.documentElement.style.setProperty("--focus-color", palette.focus);
  document.body.style.backgroundColor = palette.bg;

  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.content = palette.bg;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeName | null>(null);
  const hydrated = useRef(false);

  useEffect(() => {
    let active = true;
    const systemTheme: ThemeName =
      Appearance.getColorScheme() === "dark" ? "dark" : "light";

    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .catch(() => null)
      .then((stored) => {
        if (!active) {
          return;
        }
        setTheme(isThemeName(stored) ? stored : systemTheme);
        hydrated.current = true;
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!theme) {
      return;
    }

    const nextPalette = palettes[theme];
    if (Platform.OS !== "web") {
      Appearance.setColorScheme(theme);
    }
    applyDocumentTheme(nextPalette);
    SystemUI.setBackgroundColorAsync(nextPalette.bg).catch(() => undefined);

    if (hydrated.current) {
      AsyncStorage.setItem(THEME_STORAGE_KEY, theme).catch(() => undefined);
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      if (!current) {
        return current;
      }
      return current === "dark" ? "light" : "dark";
    });
  }, []);

  const value = useMemo<ThemeContextValue>(() => {
    const resolved = theme ?? "light";
    const palette = palettes[resolved];
    return {
      theme: resolved,
      palette,
      isDark: palette.isDark,
      ready: theme !== null,
      toggleTheme,
    };
  }, [theme, toggleTheme]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
      {theme ? <StatusBar style={theme === "dark" ? "light" : "dark"} /> : null}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }
  return value;
}
