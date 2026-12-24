import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import type { Recipe } from '../../data/models';
import { AppIcon, getRecipeTypeIcon, getRecipeTypeColor } from '../common/AppIcon';
import { PressableScale, AnimatedProgressBar } from '../motion';
import {
  useTheme,
  useThemedStyles,
  type ThemeColors,
  spacing,
  fontSize,
  borderRadius,
  shadows,
  fonts,
  tabularNums,
} from '../../theme';

interface RecipeCardProps {
  recipe: Recipe;
  onPress: () => void;
  variant?: 'vertical' | 'horizontal';
  matchPercent?: number;
}

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: 'Fácil',
  medium: 'Media',
  hard: 'Difícil',
};

export function RecipeCard({
  recipe,
  onPress,
  variant = 'vertical',
  matchPercent,
}: RecipeCardProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const DIFFICULTY_STYLES: Record<string, { bg: string; text: string }> = {
    easy: { bg: colors.successBg, text: colors.success },
    medium: { bg: colors.warningBg, text: colors.warning },
    hard: { bg: colors.errorBg, text: colors.error },
  };

  const TYPE_ACCENT: Record<string, { bg: string; tab: string }> = {
    dish: { bg: colors.surfaceMint, tab: colors.primary },
    dessert: { bg: colors.surfaceRose, tab: colors.secondary },
    drink: { bg: colors.surfaceLavender, tab: colors.primaryLight },
    bakery: { bg: colors.surfaceButter, tab: colors.accent },
  };

  const isVertical = variant === 'vertical';
  const accent = TYPE_ACCENT[recipe.type] ?? TYPE_ACCENT.dish;
  const diffStyle = DIFFICULTY_STYLES[recipe.difficulty] ?? DIFFICULTY_STYLES.easy;
  const diffLabel = DIFFICULTY_LABELS[recipe.difficulty] ?? 'Fácil';
  const totalTime = recipe.prepTime + recipe.cookTime;

  let firstTag: string | null = null;
  if (Array.isArray(recipe.tags) && recipe.tags.length > 0) {
    firstTag = recipe.tags[0];
  } else if (typeof recipe.tags === 'string') {
    try {
      const parsed = JSON.parse(recipe.tags);
      if (Array.isArray(parsed) && parsed.length > 0) {
        firstTag = parsed[0];
      }
    } catch {
      // ignore invalid json
    }
  }

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.97}
      style={[isVertical ? styles.vertical : styles.horizontal, shadows.sm]}
      accessibilityRole="button"
      accessibilityLabel={recipe.name}
    >
      {/* Index-card top tab strip */}
      <View style={[styles.indexStrip, { backgroundColor: accent.tab }]} />

      <View
        style={[
          isVertical ? styles.imageVertical : styles.imageHorizontal,
          { backgroundColor: accent.bg },
        ]}
      >
        {recipe.imageUri ? (
          <Image
            source={{ uri: recipe.imageUri }}
            style={isVertical ? styles.imageVertical : styles.imageHorizontal}
          />
        ) : (
          <View style={styles.iconBadge}>
            <AppIcon
              name={getRecipeTypeIcon(recipe.type)}
              size={isVertical ? 'lg' : 'md'}
              color={getRecipeTypeColor(recipe.type, colors)}
            />
          </View>
        )}
        <View style={[styles.diffBadge, { backgroundColor: diffStyle.bg }]}>
          <Text style={[styles.diffText, { color: diffStyle.text }]}>{diffLabel}</Text>
        </View>
      </View>

      <View style={isVertical ? styles.infoVertical : styles.infoHorizontal}>
        <Text style={styles.name} numberOfLines={2}>
          {recipe.name}
        </Text>

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <AppIcon name="time-outline" size="xs" color={colors.textSecondary} />
            <Text style={[styles.metaText, tabularNums]}>{totalTime} min</Text>
          </View>
          <View style={styles.metaSeparator} />
          <View style={styles.metaItem}>
            <AppIcon name="people-outline" size="xs" color={colors.textSecondary} />
            <Text style={[styles.metaText, tabularNums]}>{recipe.baseServings}</Text>
          </View>
        </View>

        {typeof matchPercent === 'number' ? (
          <View style={styles.matchRow}>
            <AnimatedProgressBar
              progress={matchPercent / 100}
              height={5}
              style={{ flex: 1 }}
              fillColor={matchPercent >= 80 ? colors.primary : colors.accent}
            />
            <Text style={[styles.matchLabel, tabularNums]}>{Math.round(matchPercent)}%</Text>
          </View>
        ) : null}

        {isVertical && recipe.description ? (
          <Text style={styles.description} numberOfLines={2}>
            {recipe.description}
          </Text>
        ) : null}

        {isVertical && firstTag ? (
          <View style={styles.tagPill}>
            <Text style={styles.tagPillText} numberOfLines={1}>
              {firstTag}
            </Text>
          </View>
        ) : null}
      </View>
    </PressableScale>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  vertical: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    width: 168,
    borderWidth: 1,
    borderColor: colors.border,
  },
  horizontal: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    width: 174,
    marginRight: spacing.sm + 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  indexStrip: {
    height: 3,
    width: '100%',
  },
  imageVertical: {
    width: '100%',
    height: 112,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  imageHorizontal: {
    width: '100%',
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  diffBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.xs,
  },
  diffText: {
    fontSize: 11,
    fontWeight: '700',
    fontFamily: fonts.body,
    letterSpacing: 0.2,
  },
  infoVertical: {
    padding: spacing.sm + 4,
    gap: 5,
  },
  infoHorizontal: {
    padding: spacing.sm + 4,
    gap: 4,
  },
  name: {
    fontSize: fontSize.sm + 1,
    fontWeight: '700',
    fontFamily: fonts.heading,
    color: colors.text,
    lineHeight: 20,
    minHeight: 40,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    fontFamily: fonts.body,
    fontWeight: '500',
  },
  metaSeparator: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: colors.border,
  },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  matchLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryDark,
    fontFamily: fonts.body,
  },
  description: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  tagPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.xs,
    marginTop: 4,
  },
  tagPillText: {
    fontSize: 11,
    color: colors.primaryDark,
    fontFamily: fonts.body,
    fontWeight: '600',
  },
});
