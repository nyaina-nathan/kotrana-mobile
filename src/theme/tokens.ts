export const paletteSource = {
  black: "#131112",
  white: "#FFFBFF",
} as const;

export type ThemeName = "light" | "dark";

export type Palette = {
  name: ThemeName;
  isDark: boolean;
  bg: string;
  surface: string;
  ink: string;
  inkMuted: string;
  inkSubtle: string;
  inkDisabled: string;
  rule: string;
  ruleSoft: string;
  danger: string;
  focus: string;
  card: string;
  cardBorder: string;
  shadow: string;
};

function withAlpha(hex: string, alpha: number): string {
  const value = hex.replace("#", "");
  const r = Number.parseInt(value.slice(0, 2), 16);
  const g = Number.parseInt(value.slice(2, 4), 16);
  const b = Number.parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function makePalette(name: ThemeName): Palette {
  const isDark = name === "dark";
  const bg = isDark ? paletteSource.black : paletteSource.white;
  const ink = isDark ? paletteSource.white : paletteSource.black;

  return {
    name,
    isDark,
    bg,
    surface: withAlpha(ink, isDark ? 0.07 : 0.045),
    ink,
    inkMuted: withAlpha(ink, 0.68),
    inkSubtle: withAlpha(ink, 0.55),
    inkDisabled: withAlpha(ink, 0.45),
    rule: withAlpha(ink, 0.55),
    ruleSoft: withAlpha(ink, 0.18),
    danger: isDark ? "#FFB4AB" : "#B42318",
    focus: ink,
    card: isDark ? "#1E1B1C" : "#FFFFFF",
    cardBorder: withAlpha(
      isDark ? paletteSource.white : paletteSource.black,
      isDark ? 0.09 : 0.07,
    ),
    shadow: isDark ? "#000000" : paletteSource.black,
  };
}

export const palettes: Record<ThemeName, Palette> = {
  light: makePalette("light"),
  dark: makePalette("dark"),
};

export const fonts = {
  display: "ChakraPetch_700Bold",
  displaySemi: "ChakraPetch_600SemiBold",
  body: "ChakraPetch_400Regular",
  bodyMedium: "ChakraPetch_500Medium",
  mono: "JetBrainsMono_400Regular",
  monoMedium: "JetBrainsMono_500Medium",
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  none: 0,
  sm: 2,
  md: 14,
  lg: 22,
  pill: 999,
} as const;
