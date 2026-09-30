import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import type { Recipe } from '../../data/models';
import { colors, spacing, fontSize, borderRadius, shadows, fonts } from '../../theme';

interface RecipeCardProps {
  recipe: Recipe;
  onPress: () => void;
  variant?: 'vertical' | 'horizontal';
}

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: 'Fácil',
  medium: 'Media',
  hard: 'Difícil',
};

const DIFFICULTY_COLORS: Record<string, { bg: string; text: string }> = {
  easy: { bg: '#EBF3E6', text: '#5D7C4A' },
  medium: { bg: '#FDF3E0', text: '#9B7428' },
  hard: { bg: '#FCEBE6', text: '#A8513E' },
};

const TYPE_BG: Record<string, string> = {
  dish: '#F6F0E6',
  dessert: '#F4ECE6',
  drink: '#EBF2EA',
  bakery: '#F8F1DE',
};

function RecipeTypeIcon({ type, size = 28 }: { type: string; size?: number }) {
  switch (type) {
    case 'dish':
      return <MaterialCommunityIcons name="silverware-fork-knife" size={size} color={colors.secondary} />;
    case 'dessert':
      return <MaterialCommunityIcons name="cake-variant-outline" size={size} color={colors.lavender} />;
    case 'drink':
      return <Ionicons name="wine-outline" size={size} color={colors.primary} />;
    case 'bakery':
      return <MaterialCommunityIcons name="bread-slice-outline" size={size} color="#A87938" />;
    default:
      return <Ionicons name="restaurant-outline" size={size} color={colors.primary} />;
  }
}

export function RecipeCard({ recipe, onPress, variant = 'vertical' }: RecipeCardProps) {
  const isVertical = variant === 'vertical';
  const bgColor = TYPE_BG[recipe.type] ?? colors.surfaceAlt;
  const diffConfig = DIFFICULTY_COLORS[recipe.difficulty] ?? DIFFICULTY_COLORS.easy;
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
      // ignore
    }
  }

  return (
    <TouchableOpacity
      style={[isVertical ? styles.vertical : styles.horizontal, shadows.sm]}
      onPress={onPress}
      activeOpacity={0.88}
    >
      <View style={[isVertical ? styles.imageVertical : styles.imageHorizontal, { backgroundColor: bgColor }]}>
        {recipe.imageUri ? (
          <Image source={{ uri: recipe.imageUri }} style={isVertical ? styles.imageVertical : styles.imageHorizontal} />
        ) : (
          <View style={styles.iconCircle}>
            <RecipeTypeIcon type={recipe.type} size={isVertical ? 30 : 26} />
          </View>
        )}
        <View style={[styles.diffBadge, { backgroundColor: diffConfig.bg }]}>
          <Text style={[styles.diffText, { color: diffConfig.text }]}>{diffLabel}</Text>
        </View>
      </View>
      <View style={isVertical ? styles.infoVertical : styles.infoHorizontal}>
        <Text style={styles.name} numberOfLines={2}>
          {recipe.name}
        </Text>
        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Ionicons name="time-outline" size={12} color={colors.textLight} />
            <Text style={styles.metaText}>{totalTime} min</Text>
          </View>
          <Text style={styles.metaDot}>•</Text>
          <View style={styles.metaItem}>
            <Ionicons name="people-outline" size={12} color={colors.textLight} />
            <Text style={styles.metaText}>{recipe.baseServings}</Text>
          </View>
        </View>
        {isVertical && recipe.description ? (
          <Text style={styles.description} numberOfLines={2}>
            {recipe.description}
          </Text>
        ) : null}
        {isVertical && firstTag && (
          <View style={styles.tagPill}>
            <Text style={styles.tagPillText} numberOfLines={1}>
              #{firstTag}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  vertical: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    width: 164,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  horizontal: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    width: 168,
    marginRight: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  imageVertical: {
    width: '100%',
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  imageHorizontal: {
    width: '100%',
    height: 104,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  iconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: 'rgba(255,255,255,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.9)',
  },
  placeholderVertical: {
    fontSize: 32,
  },
  placeholderHorizontal: {
    fontSize: 28,
  },
  diffBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
  },
  diffText: {
    fontSize: 10,
    fontWeight: '700',
    fontFamily: fonts.body,
    letterSpacing: 0.3,
  },
  infoVertical: {
    padding: spacing.sm + 2,
    gap: 4,
  },
  infoHorizontal: {
    padding: spacing.sm + 2,
    gap: 3,
  },
  name: {
    fontSize: fontSize.sm + 1,
    fontWeight: '700',
    fontFamily: fonts.heading,
    color: colors.text,
    lineHeight: 18,
    minHeight: 36,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  metaText: {
    fontSize: 11,
    color: colors.textSecondary,
    fontFamily: fonts.body,
    fontWeight: '500',
  },
  metaDot: {
    fontSize: 10,
    color: colors.border,
  },
  description: {
    fontSize: 11,
    fontFamily: fonts.body,
    color: colors.textLight,
    marginTop: 2,
    lineHeight: 15,
  },
  tagPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
    marginTop: 4,
  },
  tagPillText: {
    fontSize: 10,
    color: colors.primaryDark,
    fontFamily: fonts.body,
    fontWeight: '600',
  },
});
