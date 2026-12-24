import { Platform } from 'react-native';
import { lightColors, darkColors, type ThemeColors, type ResolvedTheme } from './colors';

export { lightColors, darkColors, type ThemeColors, type ResolvedTheme };
export { ThemeProvider, useTheme, useThemedStyles } from './ThemeProvider';

// Default export preserved for non-hook fallbacks
export const colors = lightColors;

export const fonts = {
  display: Platform.select({
    ios: 'Baskerville',
    android: 'serif',
    default: 'serif',
  }),
  heading: Platform.select({
    ios: 'System',
    android: 'sans-serif-medium',
    default: 'System',
  }),
  body: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    default: 'System',
  }),
  accent: Platform.select({
    ios: 'System',
    android: 'sans-serif-medium',
    default: 'System',
  }),
};

export const tabularNums = {
  fontVariant: ['tabular-nums'] as ('tabular-nums')[],
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const borderRadius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  full: 9999,
};

export const fontSize = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 22,
  xxl: 28,
  hero: 34,
};

export const shadows = {
  sm: {
    shadowColor: '#243326',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  md: {
    shadowColor: '#243326',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  lg: {
    shadowColor: '#243326',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 6,
  },
};
