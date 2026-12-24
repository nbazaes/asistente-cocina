export const lightColors = {
  // Primary Botanical Sage (high-contrast AA on cream & with white text)
  primary: '#4A6B4E',
  primaryLight: '#7A9B7E',
  primaryDark: '#2E4A32',
  // Secondary Warm Walnut / Ochre
  secondary: '#8C6D46',
  secondaryLight: '#C5AA84',
  accent: '#B58D4C',
  accentDark: '#7D5C26',
  // Muted Olive / Sage Companion
  lavender: '#5F7762',
  lavenderLight: '#C8D6C7',
  // Cream Index Card Surfaces
  background: '#F6F2E9',
  surface: '#FFFDF8',
  surfaceAlt: '#EFE9DC',
  surfaceRose: '#F3ECE4',
  surfaceMint: '#E5EEE4',
  surfaceSageStrong: '#D4E4D2',
  surfaceLavender: '#E9EFE8',
  surfaceButter: '#F7EFE0',
  // High-Contrast Sage-Tinted Ink
  text: '#1E2620',
  textSecondary: '#525E55',
  textLight: '#7D8980',
  // Crisp 1px Index Rules
  border: '#DCD4C2',
  borderSoft: '#E9E2D4',
  // Semantic States
  error: '#B84A39',
  errorBg: '#FBECE9',
  success: '#3B6E47',
  successBg: '#E4F0E6',
  warning: '#9E6B24',
  warningBg: '#FBF2E1',
  // Neutrals
  white: '#FFFFFF',
  black: '#111612',
  overlay: 'rgba(20, 28, 22, 0.42)',
};

export const darkColors: typeof lightColors = {
  // Luminous Botanical Sage on Deep Slate-Sage
  primary: '#6E9A74',
  primaryLight: '#93B798',
  primaryDark: '#B8D4BB',
  // Warm Toasted Almond
  secondary: '#C9A97E',
  secondaryLight: '#DFC5A0',
  accent: '#D4AE6E',
  accentDark: '#E5C58E',
  // Muted Sage Companion
  lavender: '#8AA58E',
  lavenderLight: '#364639',
  // Deep Warm Slate-Sage Card Surfaces
  background: '#131814',
  surface: '#1C231E',
  surfaceAlt: '#252E27',
  surfaceRose: '#2A2422',
  surfaceMint: '#213024',
  surfaceSageStrong: '#334A38',
  surfaceLavender: '#222D24',
  surfaceButter: '#2B271E',
  // Soft Cream High-Contrast Ink
  text: '#F2EEE5',
  textSecondary: '#B3BEB5',
  textLight: '#808C82',
  // Crisp 1px Index Rules on Dark
  border: '#323D34',
  borderSoft: '#28322A',
  // Semantic States
  error: '#E07B6B',
  errorBg: '#38201C',
  success: '#7FC28B',
  successBg: '#1E3323',
  warning: '#E0B46A',
  warningBg: '#362B1A',
  // Neutrals
  white: '#FFFFFF',
  black: '#0B0E0C',
  overlay: 'rgba(6, 10, 7, 0.68)',
};

export type ThemeColors = typeof lightColors;
export type ResolvedTheme = 'light' | 'dark';
