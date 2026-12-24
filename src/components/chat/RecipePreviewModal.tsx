import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ImportedRecipeData } from '../../services/RecipeImportService';
import { safeHostname } from '../../utils/url';
import {
  useTheme,
  useThemedStyles,
  type ThemeColors,
  spacing,
  fontSize,
  borderRadius,
  shadows,
  fonts,
} from '../../theme';

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: 'Fácil',
  medium: 'Media',
  hard: 'Difícil',
};

interface Props {
  visible: boolean;
  recipe: ImportedRecipeData | null;
  importUrl?: string;
  onClose: () => void;
  onSave: (data: ImportedRecipeData, importUrl?: string) => void;
}

export function RecipePreviewModal({ visible, recipe, importUrl, onClose, onSave }: Props) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  if (!recipe) return null;

  const totalTime = recipe.prepTime + recipe.cookTime;

  const grouped = groupIngredients(recipe.ingredients);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.topHandleBar}>
          <View style={styles.topHandle} />
        </View>

        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name="close" size={18} color={colors.textSecondary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {recipe.name}
          </Text>
          <TouchableOpacity onPress={() => onSave(recipe, importUrl)} style={styles.saveBtn} activeOpacity={0.8}>
            <Text style={styles.saveBtnText}>Guardar</Text>
          </TouchableOpacity>
        </View>

        {importUrl ? (
          <View style={styles.importBanner}>
            <Ionicons name="globe-outline" size={14} color={colors.primaryDark} style={{ marginRight: 5 }} />
            <Text style={styles.importBannerText}>
              Importada desde {safeHostname(importUrl)}
            </Text>
          </View>
        ) : null}

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Text style={styles.recipeName}>{recipe.name}</Text>

          {recipe.description ? (
            <Text style={styles.description}>{recipe.description}</Text>
          ) : null}

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Text style={styles.metaValue}>{DIFFICULTY_LABELS[recipe.difficulty] ?? 'Media'}</Text>
              <Text style={styles.metaLabel}>Dificultad</Text>
            </View>
            <View style={styles.metaDivider} />
            <View style={styles.metaItem}>
              <Text style={styles.metaValue}>{totalTime} min</Text>
              <Text style={styles.metaLabel}>Tiempo total</Text>
            </View>
            <View style={styles.metaDivider} />
            <View style={styles.metaItem}>
              <Text style={styles.metaValue}>{recipe.baseServings}</Text>
              <Text style={styles.metaLabel}>Porciones</Text>
            </View>
          </View>

          {recipe.tags && recipe.tags.length > 0 ? (
            <View style={styles.tagsRow}>
              {recipe.tags.map((tag, i) => (
                <View key={i} style={styles.tag}>
                  <Text style={styles.tagText}>#{tag}</Text>
                </View>
              ))}
            </View>
          ) : null}

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="list-outline" size={16} color={colors.primaryDark} style={{ marginRight: 6 }} />
              <Text style={styles.sectionTitle}>Ingredientes</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>{recipe.ingredients.length}</Text>
              </View>
            </View>
            {grouped.map((group, gi) => (
              <View key={gi} style={styles.groupSection}>
                {group.groupName ? (
                  <Text style={styles.groupName}>{group.groupName}</Text>
                ) : null}
                {group.items.map((ing, ii) => (
                  <View key={ii} style={styles.ingredientRow}>
                    <Text style={styles.ingredientName}>
                      {ing.optional ? '• ' : ''}{ing.name}
                      {ing.optional ? <Text style={styles.optionalLabel}> (opcional)</Text> : null}
                    </Text>
                    <Text style={styles.ingredientQty}>
                      {ing.quantity > 0 ? `${ing.quantity} ${ing.unit}` : '—'}
                    </Text>
                  </View>
                ))}
              </View>
            ))}
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="flame-outline" size={16} color={colors.primaryDark} style={{ marginRight: 6 }} />
              <Text style={styles.sectionTitle}>Preparación</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>{recipe.steps.length}</Text>
              </View>
            </View>
            {recipe.steps.map((step, i) => (
              <View key={i} style={styles.stepRow}>
                <View style={styles.stepNumber}>
                  <Text style={styles.stepNumberText}>{i + 1}</Text>
                </View>
                <View style={styles.stepContent}>
                  <Text style={styles.stepDescription}>{step.description}</Text>
                  {step.durationMinutes != null && step.durationMinutes > 0 ? (
                    <View style={styles.stepDurationRow}>
                      <Ionicons name="time-outline" size={13} color={colors.textSecondary} style={{ marginRight: 3 }} />
                      <Text style={styles.stepDuration}>{step.durationMinutes} min</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            ))}
          </View>

          <View style={{ height: spacing.xl }} />
        </ScrollView>

        <View style={[styles.bottomBar, { paddingBottom: spacing.md + insets.bottom }]}>
          <TouchableOpacity
            style={styles.bottomSaveBtn}
            onPress={() => onSave(recipe, importUrl)}
            activeOpacity={0.85}
          >
            <Ionicons name="bookmark-outline" size={18} color={colors.white} style={{ marginRight: 8 }} />
            <Text style={styles.bottomSaveBtnText}>Guardar en mi recetario</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

interface GroupedIngredients {
  groupName: string | null;
  items: ImportedRecipeData['ingredients'];
}

function groupIngredients(ingredients: ImportedRecipeData['ingredients']): GroupedIngredients[] {
  const map = new Map<string | null, ImportedRecipeData['ingredients']>();
  for (const ing of ingredients) {
    const key = ing.group ?? null;
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(ing);
  }
  return Array.from(map.entries()).map(([groupName, items]) => ({ groupName, items }));
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topHandleBar: {
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  topHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderSoft,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '700',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: fontSize.md,
    fontFamily: fonts.heading,
    fontWeight: '700',
    color: colors.text,
    marginHorizontal: spacing.sm,
  },
  saveBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.full,
    ...shadows.sm,
  },
  saveBtnText: {
    color: colors.white,
    fontSize: fontSize.sm,
    fontWeight: '700',
    fontFamily: fonts.body,
  },
  importBanner: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surfaceMint,
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(74, 124, 89, 0.15)',
  },
  importBannerText: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    color: colors.primaryDark,
    textAlign: 'center',
    fontWeight: '600',
  },
  scrollContent: {
    padding: spacing.md,
  },
  recipeName: {
    fontSize: fontSize.xl,
    fontFamily: fonts.display,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  flourish: {
    textAlign: 'center',
    fontSize: 12,
    color: colors.primary,
    letterSpacing: 4,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  description: {
    fontSize: fontSize.sm,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    fontStyle: 'italic',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    ...shadows.sm,
  },
  metaItem: {
    alignItems: 'center',
    flex: 1,
  },
  metaDivider: {
    width: 1,
    height: 30,
    backgroundColor: colors.borderSoft,
  },
  metaValue: {
    fontSize: fontSize.md,
    fontWeight: '700',
    fontFamily: fonts.heading,
    color: colors.primaryDark,
  },
  metaLabel: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    color: colors.textLight,
    marginTop: 2,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  tag: {
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  tagText: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  section: {
    marginTop: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  sectionBullet: {
    fontSize: 10,
    color: colors.primary,
  },
  sectionTitle: {
    fontSize: fontSize.md,
    fontFamily: fonts.heading,
    fontWeight: '700',
    color: colors.text,
  },
  countBadge: {
    backgroundColor: colors.surfaceMint,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 1,
    marginLeft: spacing.xs,
  },
  countBadgeText: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.primaryDark,
    fontFamily: fonts.body,
  },
  groupSection: {
    marginBottom: spacing.xs,
  },
  groupName: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    fontFamily: fonts.body,
    color: colors.primaryDark,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: spacing.xs,
    marginTop: spacing.xs,
  },
  ingredientRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  ingredientName: {
    fontSize: fontSize.sm,
    fontFamily: fonts.body,
    color: colors.text,
    flex: 1,
    marginRight: spacing.md,
  },
  optionalLabel: {
    color: colors.textLight,
    fontStyle: 'italic',
    fontSize: fontSize.xs,
  },
  ingredientQty: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    fontFamily: fonts.body,
    color: colors.textSecondary,
  },
  stepRow: {
    flexDirection: 'row',
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  stepNumber: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  stepNumberText: {
    color: colors.white,
    fontWeight: '700',
    fontFamily: fonts.body,
    fontSize: fontSize.xs,
  },
  stepContent: {
    flex: 1,
  },
  stepDescription: {
    fontSize: fontSize.sm,
    fontFamily: fonts.body,
    color: colors.text,
    lineHeight: 20,
  },
  stepDurationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  stepDuration: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  bottomBar: {
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
  bottomSaveBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    ...shadows.sm,
  },
  bottomSaveBtnText: {
    color: colors.white,
    fontSize: fontSize.md,
    fontWeight: '700',
    fontFamily: fonts.body,
  },
});
