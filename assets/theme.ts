import { Dimensions } from "react-native";
import {
  configureFonts,
  MD3LightTheme as DefaultTheme,
  MD3DarkTheme,
  MD3Theme,
  useTheme,
   
} from "react-native-paper";
import { MD3Type } from "react-native-paper/lib/typescript/types";

export const DEFAULT_THEME_PREFERENCE = "auto" as const;

const isDesktop = Dimensions.get("window").width > 600;
const fontConfig: Record<string, Partial<MD3Type>> = {
  default: {
    fontFamily: "RedHatText",
    letterSpacing: 0.5,
    lineHeight: 22,
    fontSize: isDesktop ? 18 : 12,
  },
  displayLarge: {
    fontFamily: "Piazzolla-ExtraBold",
    lineHeight: isDesktop ? 58 : 45,
    fontSize: isDesktop ? 50 : 45,
  },
  displayMedium: {
    fontFamily: "Piazzolla-ExtraBold",
    lineHeight: isDesktop ? 55 : 38,
    fontSize: isDesktop ? 45 : 30,
  },
  displaySmall: {
    fontFamily: "Piazzolla-ExtraBold",
    fontSize: isDesktop ? 40 : 26,
    lineHeight: isDesktop ? 48 : 32,
  },
  headlineSmall: {
    fontFamily: "Piazzolla-ExtraBold",
    fontSize: isDesktop ? 24 : 20,
    lineHeight: isDesktop ? 28 : 24,
    letterSpacing: 0,
  },

  headlineMedium: {
    fontFamily: "Piazzolla-ExtraBold",
    letterSpacing: 0,
    fontSize: isDesktop ? 30 : 24,
  },

  headlineLarge: {
    fontFamily: "Piazzolla-ExtraBold",
    fontSize: isDesktop ? 32 : 28,
    letterSpacing: 0,
    lineHeight: 40,
  },
  titleSmall: {
    fontFamily: "Piazzolla-ExtraBold",
    fontSize: 14,
    letterSpacing: 0.1,
    lineHeight: 20,
  },

  titleMedium: {
    fontFamily: "Piazzolla-ExtraBold",
    fontSize: 16,
    letterSpacing: 0.15,
    lineHeight: 24,
  },

  titleLarge: {
    fontFamily: "Piazzolla-ExtraBold",
    fontSize: 22,
    letterSpacing: 0,
    lineHeight: 28,
  },
  labelSmall: {
    fontFamily: "RedHatText-Medium",
    fontSize: 11,
    letterSpacing: 0.5,
    lineHeight: 16,
  },

  labelMedium: {
    fontFamily: "RedHatText-Medium",
    fontSize: isDesktop ? 14 : 12,
    letterSpacing: 0.5,
    lineHeight: isDesktop ? 18 : 16,
  },

  labelLarge: {
    fontFamily: "RedHatText-Bold",
    letterSpacing: 0.1,
    fontSize: isDesktop ? 18 : 16,
    lineHeight: isDesktop ? 22 : 20,
  },
  bodySmall: {
    fontFamily: "RedHatText",
    letterSpacing: 0.4,
    fontSize: isDesktop ? 14 : 10,
    lineHeight: isDesktop ? 20 : 18,
  },

  bodyMedium: {
    fontFamily: "RedHatText-Light",
    letterSpacing: 0.25,
    fontSize: isDesktop ? 20 : 17,
    lineHeight: isDesktop ? 26 : 24,
  },

  bodyLarge: {
    fontFamily: "RedHatText-Light",
    letterSpacing: 0.15,
    fontSize: isDesktop ? 26 : 20,
    lineHeight: isDesktop ? 32 : 28,
  },
};

interface MyTheme extends MD3Theme {
  colors: MD3Theme["colors"] & {
    nature: string;
    onNature: string;
  };
}
export const useAppTheme = () => useTheme<MyTheme>();

export const lightTheme: MyTheme = {
  ...DefaultTheme,
  ...{
    colors: {
      ...DefaultTheme.colors,
      primary: "#000000",
      onPrimary: "#ffffff",
      primaryContainer: "#000000",
      onPrimaryContainer: "#ffffff",
      secondary: "#DF442E",
      onSecondary: "#ffffff",
      secondaryContainer: "#FADEBC",
      onSecondaryContainer: "#56442A",
      tertiary: "#644fab",
      onTertiary: "#ffffffff",
      tertiaryContainer: "#e7deff",
      onTertiaryContainer: "#463D66",
      nature: "#0F995D",
      onNature: "#ffffff",
      error: "#ba1a1a",
      onError: "#0b0202",
      errorContainer: "#ffdad6",
      onErrorContainer: "#410002",
      background: "#FFF8EE",
      onBackground: "#1e1b16",
      surface: "#ffedc8ff",
      onSurface: "#1e1b16",
      surfaceVariant: "#FFF5E0",
      onSurfaceVariant: "#4d4639",
      outline: "#7e7667",
      outlineVariant: "#d0c5b4",
      shadow: "#00000000",
      scrim: "#000000",
      inverseSurface: "#33302a",
      inverseOnSurface: "#f7f0e7",
      inversePrimary: "#f0c048",
      elevation: {
        level0: "transparent",
        level1: "hsla(40, 100%, 98%, 1.00)",
        level2: "hsla(40, 100%, 96%, 1.00)",
        level3: "hsla(40, 100%, 94%, 1.00)",
        level4: "hsla(40, 100%, 92%, 1.00)",
        level5: "hsla(40, 100%, 90%, 1.00)",
      },
      surfaceDisabled: "rgba(30, 27, 22, 0.12)",
      onSurfaceDisabled: "rgba(30, 27, 22, 0.38)",
      backdrop: "rgba(54, 48, 36, 0.4)",
    },
  },

  fonts: configureFonts({ config: fontConfig }),
};

export const darkTheme: MyTheme = {
  ...MD3DarkTheme,
  ...{
    colors: {
      ...MD3DarkTheme.colors,
      primary: "#f0c048",
      onPrimary: "#1e1b16",
      primaryContainer: "#4d4738",
      onPrimaryContainer: "#f7f0e7",
      secondary: "#FF5C42",
      onSecondary: "#1e1b16",
      secondaryContainer: "#56442A",
      onSecondaryContainer: "#FADEBC",
      tertiary: "#9b7fff",
      onTertiary: "#1e1b16",
      tertiaryContainer: "#463D66",
      onTertiaryContainer: "#e7deff",
      nature: "#0F995D",
      onNature: "#1e1b16",
      error: "#ffb4ab",
      onError: "#690005",
      errorContainer: "#93000a",
      onErrorContainer: "#ffdad6",
      background: "#1e1b16",
      onBackground: "#e8e2d9",
      surface: "#2d2a23",
      onSurface: "#e8e2d9",
      surfaceVariant: "#3d3a33",
      onSurfaceVariant: "#cdc5b4",
      outline: "#968e7e",
      outlineVariant: "#4d4639",
      shadow: "#00000000",
      scrim: "#000000",
      inverseSurface: "#e8e2d9",
      inverseOnSurface: "#33302a",
      inversePrimary: "#000000",
      elevation: {
        level0: "rgba(0, 0, 0, 0.00)",
        level1: "rgba(45, 42, 35, 1.00)",
        level2: "rgba(53, 50, 43, 1.00)",
        level3: "rgba(61, 58, 51, 1.00)",
        level4: "rgba(69, 66, 59, 1.00)",
        level5: "rgba(77, 74, 67, 1.00)",
      },
      surfaceDisabled: "rgba(232, 226, 217, 0.12)",
      onSurfaceDisabled: "rgba(232, 226, 217, 0.38)",
      backdrop: "rgba(54, 48, 36, 0.4)",
    },
  },

  fonts: configureFonts({ config: fontConfig }),
};

export type AppMode = "en" | "mi";

/**
 * The two worlds of the app share one token set. Én (the private side: Otthon,
 * Napló, Segítség) is the app's original cream palette, so it needs no
 * overrides; Mi (the community side) is lavender, so the user can always tell
 * which side they are on. Only the grounds and the accent move — buttons stay
 * black/gold on both sides.
 */
export const modeTokens = {
  en: {
    light: { switchActive: "#FDEBC8", accent: "#C8361F" },
    dark: { switchActive: "#4d4738", accent: "#FF5C42" },
  },
  mi: {
    // "Rózsa chipek": a greyish-lavender ground (the only purple), rose chips and switch, butter
    // pins and "search here" button, a deeper rose for text accents. See design/kerelmek/README.md.
    light: {
      // The active tab's pill: a light rose, so the deep rose icon on it stays readable.
      switchActive: "#EBCAD8",
      accent: "#8F4F6E",
      pin: "#F5E1A7",
      onPin: "#4A3B10",
      // The rose contour of a pin: the butter alone hardly shows on the light map.
      pinRing: "#BF7D99",
      // The contour of the picked pin: the deeper rose of the text accents.
      pinRingSelected: "#8F4F6E",
      // The one butter call to action of a screen ("Keress ezen a környéken").
      highlight: "#F5E1A7",
      onHighlight: "#4A3B10",
      background: "#F8F5FC",
      surface: "#E8E1F6",
      surfaceVariant: "#F0EBF9",
      tertiaryContainer: "#F0D9E3",
      onTertiaryContainer: "#4A2234",
      secondaryContainer: "#BF7D99",
      onSecondaryContainer: "#ffffff",
      // Neutrals tinted towards the lavender ground (a little chroma, never a colour of their
      // own), in place of the Én side's warm, brownish greys: text, icons, lines, snackbars.
      onSurface: "#1F1B26",
      onSurfaceVariant: "#4E4759",
      outline: "#828282",
      outlineVariant: "#D8D2E2",
      inverseSurface: "#332F3B",
      inverseOnSurface: "#F4F0F8",
      surfaceDisabled: "rgba(31, 27, 38, 0.12)",
      onSurfaceDisabled: "rgba(31, 27, 38, 0.38)",
      primaryContainer: "#000000",
      onPrimaryContainer: "#ffffff",
      elevation: {
        level0: "transparent",
        level1: "hsla(262, 45%, 99%, 1.00)",
        level2: "hsla(262, 45%, 97%, 1.00)",
        level3: "hsla(262, 45%, 95%, 1.00)",
        level4: "hsla(262, 45%, 93%, 1.00)",
        level5: "hsla(262, 45%, 91%, 1.00)",
      },
    },
    dark: {
      switchActive: "#6B3F55",
      accent: "#E0A6BE",
      pin: "#F5E1A7",
      onPin: "#4A3B10",
      pinRing: "#BF7D99",
      // On the dark map the picked pin's contour is the light rose: the deep one would sink in.
      pinRingSelected: "#E0A6BE",
      highlight: "#4D4326",
      onHighlight: "#F5E1A7",
      background: "#1E1A2C",
      surface: "#2B2640",
      surfaceVariant: "#362F4D",
      tertiaryContainer: "#5A3A4B",
      onTertiaryContainer: "#FBE3EC",
      secondaryContainer: "#6B3F55",
      onSecondaryContainer: "#FBE3EC",
      onSurface: "#E9E4F0",
      onSurfaceVariant: "#CAC3D6",
      outline: "#958DA3",
      outlineVariant: "#4A4459",
      inverseSurface: "#E9E4F0",
      inverseOnSurface: "#332F3B",
      surfaceDisabled: "rgba(233, 228, 240, 0.12)",
      onSurfaceDisabled: "rgba(233, 228, 240, 0.38)",
      // The gold buttons' container: the dark butter, not the Én side's olive.
      primaryContainer: "#4D4326",
      onPrimaryContainer: "#F5E1A7",
      elevation: {
        level0: "rgba(0, 0, 0, 0.00)",
        level1: "rgba(43, 38, 64, 1.00)",
        level2: "rgba(48, 42, 71, 1.00)",
        level3: "rgba(53, 47, 78, 1.00)",
        level4: "rgba(58, 52, 85, 1.00)",
        level5: "rgba(63, 57, 92, 1.00)",
      },
    },
  },
} as const;

const buildMiTheme = (base: MyTheme, isDark: boolean): MyTheme => {
  const {
    accent, background, surface, surfaceVariant, tertiaryContainer, onTertiaryContainer,
    secondaryContainer, onSecondaryContainer, outlineVariant, elevation,
    onSurface, onSurfaceVariant, outline, inverseSurface, inverseOnSurface,
    surfaceDisabled, onSurfaceDisabled, primaryContainer, onPrimaryContainer,
  } = modeTokens.mi[isDark ? "dark" : "light"];
  return {
    ...base,
    colors: {
      ...base.colors,
      // The accent of the Mi side (titles, active tab) is the rose, not the Én coral.
      secondary: accent,
      tertiary: accent,
      tertiaryContainer,
      onTertiaryContainer,
      secondaryContainer,
      onSecondaryContainer,
      background,
      surface,
      surfaceVariant,
      outlineVariant,
      outline,
      onBackground: onSurface,
      onSurface,
      onSurfaceVariant,
      inverseSurface,
      inverseOnSurface,
      surfaceDisabled,
      onSurfaceDisabled,
      primaryContainer,
      onPrimaryContainer,
      elevation: { ...elevation },
    },
  };
};

export const miLightTheme = buildMiTheme(lightTheme, false);
export const miDarkTheme = buildMiTheme(darkTheme, true);

// Helper function to get theme based on preference and the side of the app
export const getTheme = (isDark: boolean, mode: AppMode = "en"): MD3Theme => {
  if (mode === "mi") return isDark ? miDarkTheme : miLightTheme;
  return isDark ? darkTheme : lightTheme;
};

// Default export for static imports (defaults to light theme)
// Components should use this with useAppTheme() from react-native-paper
export const theme = lightTheme;
