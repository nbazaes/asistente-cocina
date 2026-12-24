import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, type ThemeColors } from '../../theme';

export type AppIconName = keyof typeof Ionicons.glyphMap;
export type AppIconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const SIZE_MAP: Record<AppIconSize, number> = {
  xs: 14,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 30,
};

interface AppIconProps {
  name: AppIconName;
  size?: AppIconSize | number;
  color?: string;
}

export function AppIcon({ name, size = 'md', color }: AppIconProps) {
  const { colors } = useTheme();
  const numericSize = typeof size === 'number' ? size : SIZE_MAP[size];
  return <Ionicons name={name} size={numericSize} color={color ?? colors.text} />;
}

export function getRecipeTypeIcon(type: string): AppIconName {
  switch (type) {
    case 'dish':
      return 'restaurant-outline';
    case 'dessert':
      return 'ice-cream-outline';
    case 'drink':
      return 'wine-outline';
    case 'bakery':
      return 'cafe-outline';
    default:
      return 'book-outline';
  }
}

export function getRecipeTypeColor(type: string, palette?: ThemeColors): string {
  const c = palette;
  switch (type) {
    case 'dish':
      return c?.primaryDark ?? '#2E4A32';
    case 'dessert':
      return c?.secondary ?? '#8C6D46';
    case 'drink':
      return c?.primary ?? '#4A6B4E';
    case 'bakery':
      return c?.accentDark ?? '#7D5C26';
    default:
      return c?.primaryDark ?? '#2E4A32';
  }
}
