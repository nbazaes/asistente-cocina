import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance, useColorScheme, type ColorSchemeName } from 'react-native';
import { useSettingsStore, type ThemePreference } from '../stores/useSettingsStore';
import { darkColors, lightColors, type ResolvedTheme, type ThemeColors } from './colors';

interface ThemeContextValue {
  colors: ThemeColors;
  resolvedTheme: ResolvedTheme;
  isDark: boolean;
  themePreference: ThemePreference;
  setThemePreference: (pref: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  colors: lightColors,
  resolvedTheme: 'light',
  isDark: false,
  themePreference: 'system',
  setThemePreference: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const hookScheme = useColorScheme();
  const [appearanceScheme, setAppearanceScheme] = useState<ColorSchemeName | null>(() =>
    Appearance.getColorScheme() ?? null,
  );
  const themePreference = useSettingsStore((s) => s.themePreference);
  const setThemePreference = useSettingsStore((s) => s.setThemePreference);

  useEffect(() => {
    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      setAppearanceScheme(colorScheme ?? null);
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    // Sync native Appearance override when available; 'unspecified' restores OS system theme
    if (typeof Appearance.setColorScheme === 'function') {
      Appearance.setColorScheme(themePreference === 'system' ? 'unspecified' : themePreference);
      setAppearanceScheme(Appearance.getColorScheme() ?? null);
    }
  }, [themePreference]);

  const effectiveSystemScheme = hookScheme ?? appearanceScheme;

  const value = useMemo<ThemeContextValue>(() => {
    const resolvedTheme: ResolvedTheme =
      themePreference === 'system'
        ? effectiveSystemScheme === 'dark'
          ? 'dark'
          : 'light'
        : themePreference;
    const isDark = resolvedTheme === 'dark';
    return {
      colors: isDark ? darkColors : lightColors,
      resolvedTheme,
      isDark,
      themePreference,
      setThemePreference,
    };
  }, [effectiveSystemScheme, themePreference, setThemePreference]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

export function useThemedStyles<T>(factory: (colors: ThemeColors) => T): T {
  const { colors } = useTheme();
  return useMemo(() => factory(colors), [colors, factory]);
}
