import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Modal,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRepositories } from '../../src/data/repositories/RepositoryProvider';
import { useRecipeStore } from '../../src/stores/useRecipeStore';
import { useAlertStore, showAlert } from '../../src/stores/useAlertStore';
import { scaleRecipe, getScaledStepsDescription } from '../../src/services/ScalingService';
import { ServingSelector } from '../../src/components/recipe/ServingSelector';
import { ChatbotView, type RecipeContext } from '../../src/components/chat/ChatbotView';
import { DirectShareModal } from '../../src/components/recipe/DirectShareModal';
import type { RecipeWithDetails, ScaledRecipe } from '../../src/data/models';
import { Ionicons } from '@expo/vector-icons';
import { AppIcon } from '../../src/components/common/AppIcon';
import { SoniaAvatar } from '../../src/components/common/SoniaAvatar';
import { AnimatedProgressBar, FadeSlideIn, PressableScale } from '../../src/components/motion';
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
} from '../../src/theme';

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: 'Fácil',
  medium: 'Media',
  hard: 'Difícil',
};

export default function RecipeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const DIFFICULTY_COLORS: Record<string, { bg: string; text: string }> = {
    easy: { bg: colors.successBg, text: colors.success },
    medium: { bg: colors.warningBg, text: colors.warning },
    hard: { bg: colors.errorBg, text: colors.error },
  };
  const { recipeRepository } = useRepositories();
  const { deleteRecipe } = useRecipeStore();
  const [recipe, setRecipe] = useState<RecipeWithDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [servings, setServings] = useState(0);
  const [chatModalVisible, setChatModalVisible] = useState(false);
  const [shareModalVisible, setShareModalVisible] = useState(false);

  // Interactive Checklist states
  const [checkedIngredients, setCheckedIngredients] = useState<Set<string>>(new Set());
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!id) return;
    recipeRepository.getById(id).then((r) => {
      setRecipe(r);
      if (r) setServings(r.baseServings);
      setLoading(false);
    });
  }, [id]);

  const toggleIngredientCheck = (ingId: string) => {
    setCheckedIngredients((prev) => {
      const next = new Set(prev);
      if (next.has(ingId)) next.delete(ingId);
      else next.add(ingId);
      return next;
    });
  };

  const toggleStepComplete = (stepIndex: number) => {
    setCompletedSteps((prev) => {
      const next = new Set(prev);
      if (next.has(stepIndex)) next.delete(stepIndex);
      else next.add(stepIndex);
      return next;
    });
  };

  const resetChecklist = () => {
    setCheckedIngredients(new Set());
    setCompletedSteps(new Set());
  };

  const scaled = useMemo<ScaledRecipe | null>(() => {
    if (!recipe) return null;
    return scaleRecipe(recipe, servings);
  }, [recipe, servings]);

  const scaledSteps = useMemo(() => {
    if (!recipe) return [];
    return getScaledStepsDescription(recipe.steps, servings / recipe.baseServings);
  }, [recipe, servings]);

  const recipeContext = useMemo<RecipeContext | null>(() => {
    if (!recipe) return null;
    return {
      name: recipe.name,
      description: recipe.description ?? undefined,
      ingredients: recipe.ingredients
        .map((i) => `${i.quantity} ${i.unit} de ${i.name}${i.optional ? ' (opcional)' : ''}`)
        .join('; '),
      steps: recipe.steps
        .map((s, i) => `${i + 1}. ${s.description}${s.durationMinutes ? ` (${s.durationMinutes} min)` : ''}`)
        .join(' | '),
      difficulty: DIFFICULTY_LABELS[recipe.difficulty] ?? recipe.difficulty,
      prepTime: recipe.prepTime,
      cookTime: recipe.cookTime,
      baseServings: recipe.baseServings,
    };
  }, [recipe]);

  const handleDelete = () => {
    if (!recipe) return;
    showAlert(
      'Eliminar receta',
      `¿Seguro que deseas eliminar "${recipe.name}" de tu recetario? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            await deleteRecipe(recipeRepository, recipe.id);
            router.back();
          },
        },
      ],
      'trash-outline',
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!recipe || !scaled) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={styles.notFound}>Receta no encontrada</Text>
        <TouchableOpacity onPress={() => router.back()} style={styles.backLinkBtn}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <AppIcon name="arrow-back" size="sm" color={colors.primaryDark} />
            <Text style={styles.backLink}>Volver a recetas</Text>
          </View>
        </TouchableOpacity>
      </View>
    );
  }

  const totalTime = recipe.prepTime + recipe.cookTime;
  const diffConfig = DIFFICULTY_COLORS[recipe.difficulty] ?? DIFFICULTY_COLORS.easy;
  const hasProgress = checkedIngredients.size > 0 || completedSteps.size > 0;
  const totalCheckable = scaled.scaledIngredients.length + scaledSteps.length;
  const completedCount = checkedIngredients.size + completedSteps.size;
  const cookingProgress = totalCheckable > 0 ? completedCount / totalCheckable : 0;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: 90 + insets.bottom }]} showsVerticalScrollIndicator={false}>
        {/* Navigation Bar */}
        <View style={styles.headerBar}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backBtn}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="arrow-back" size={20} color={colors.primaryDark} />
          </TouchableOpacity>
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={() => setShareModalVisible(true)}
              style={styles.actionIconButton}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            >
              <Ionicons name="share-outline" size={19} color={colors.primaryDark} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push(`/recipe/add?id=${recipe.id}`)}
              style={styles.actionIconButton}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            >
              <Ionicons name="create-outline" size={19} color={colors.primaryDark} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleDelete}
              style={[styles.actionIconButton, styles.deleteBtn]}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            >
              <Ionicons name="trash-outline" size={19} color={colors.error} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Recipe Title & Header */}
        <FadeSlideIn delay={0} offsetY={8}>
          <Text style={styles.recipeName}>{recipe.name}</Text>
          {recipe.description ? (
            <Text style={styles.description}>{recipe.description}</Text>
          ) : null}
        </FadeSlideIn>

        {/* Meta summary card */}
        <FadeSlideIn delay={60} offsetY={10}>
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <View style={[styles.diffBadge, { backgroundColor: diffConfig.bg }]}>
                <Text style={[styles.diffText, { color: diffConfig.text }]}>
                  {DIFFICULTY_LABELS[recipe.difficulty]}
                </Text>
              </View>
              <Text style={styles.metaLabel}>Dificultad</Text>
            </View>
            <View style={styles.metaDivider} />
            <View style={styles.metaItem}>
              <Text style={[styles.metaValue, tabularNums]}>{totalTime} min</Text>
              <Text style={[styles.metaLabel, tabularNums]}>
                {recipe.prepTime} prep · {recipe.cookTime} cocc
              </Text>
            </View>
            <View style={styles.metaDivider} />
            <View style={styles.metaItem}>
              <Text style={[styles.metaValue, tabularNums]}>{recipe.baseServings}</Text>
              <Text style={styles.metaLabel}>Porciones base</Text>
            </View>
          </View>
        </FadeSlideIn>

        {/* Live Cooking Progress Bar */}
        {totalCheckable > 0 && (
          <View style={{ marginBottom: spacing.md }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <AppIcon name="checkmark-done-outline" size="xs" color={colors.primaryDark} />
                <Text style={[styles.metaLabel, { color: colors.textSecondary, fontWeight: '600' }]}>
                  Progreso en cocina
                </Text>
              </View>
              <Text style={[styles.metaLabel, tabularNums, { color: colors.primaryDark, fontWeight: '700' }]}>
                {completedCount}/{totalCheckable} ({Math.round(cookingProgress * 100)}%)
              </Text>
            </View>
            <AnimatedProgressBar progress={cookingProgress} height={7} />
          </View>
        )}

        {/* Serving Scaler */}
        <View style={styles.servingSection}>
          <View style={styles.servingHeaderRow}>
            <Text style={styles.sectionSubtitle}>Ajustar Porciones</Text>
            {servings !== recipe.baseServings && (
              <TouchableOpacity onPress={() => setServings(recipe.baseServings)}>
                <Text style={styles.resetServingLink}>Restablecer base ({recipe.baseServings})</Text>
              </TouchableOpacity>
            )}
          </View>
          <ServingSelector value={servings} onChange={setServings} baseServing={recipe.baseServings} />
        </View>

        {/* Ingredients Section with Interactive Checklist */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <AppIcon name="list-outline" size="sm" color={colors.primaryDark} />
              <Text style={styles.sectionTitle}>
                Ingredientes
                {servings !== recipe.baseServings ? ` (×${scaled.scaleFactor.toFixed(1)})` : ''}
              </Text>
            </View>
            <Text style={styles.checklistHint}>Toca para marcar</Text>
          </View>

          {groupedIngredients(scaled.scaledIngredients).map((group, gi) => (
            <View key={gi} style={styles.groupSection}>
              {group.name ? (
                <Text style={styles.groupName}>{group.name}</Text>
              ) : null}
              {group.items.map((ing) => {
                const isChecked = checkedIngredients.has(ing.id);
                return (
                  <TouchableOpacity
                    key={ing.id}
                    style={[styles.ingredientRow, isChecked && styles.ingredientRowChecked]}
                    onPress={() => toggleIngredientCheck(ing.id)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.checkbox, isChecked && styles.checkboxChecked]}>
                      {isChecked && <Ionicons name="checkmark" size={13} color={colors.white} />}
                    </View>
                    <Text
                      style={[
                        styles.ingredientName,
                        isChecked && styles.ingredientNameChecked,
                      ]}
                    >
                      {ing.name}
                      {ing.optional ? <Text style={styles.optional}> (opcional)</Text> : null}
                    </Text>
                    <Text
                      style={[
                        styles.ingredientQty,
                        servings !== recipe.baseServings && ing.scalable && styles.ingredientQtyScaled,
                        isChecked && styles.ingredientQtyChecked,
                      ]}
                    >
                      {ing.displayQuantity}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </View>

        {/* Preparation Steps Section with Interactive Cooking Mode */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <AppIcon name="flame-outline" size="sm" color={colors.primaryDark} />
              <Text style={styles.sectionTitle}>Preparación</Text>
            </View>
            {hasProgress && (
              <TouchableOpacity onPress={resetChecklist}>
                <Text style={styles.resetChecklistLink}>Reiniciar progreso</Text>
              </TouchableOpacity>
            )}
          </View>

          {scaledSteps.map((step, i) => {
            const isCompleted = completedSteps.has(i);
            return (
              <TouchableOpacity
                key={i}
                style={[styles.stepCard, isCompleted && styles.stepCardCompleted]}
                onPress={() => toggleStepComplete(i)}
                activeOpacity={0.8}
              >
                <View style={[styles.stepNumber, isCompleted && styles.stepNumberCompleted]}>
                  {isCompleted ? (
                    <Ionicons name="checkmark" size={14} color={colors.white} />
                  ) : (
                    <Text style={styles.stepNumberText}>{i + 1}</Text>
                  )}
                </View>
                <View style={styles.stepContent}>
                  <Text
                    style={[
                      styles.stepDescription,
                      isCompleted && styles.stepDescriptionCompleted,
                    ]}
                  >
                    {step.description}
                  </Text>
                  {step.scaledDuration != null && step.scaledDuration > 0 && (
                    <View style={styles.stepTimerPill}>
                      <Ionicons name="time-outline" size={12} color={colors.textSecondary} style={{ marginRight: 3 }} />
                      <Text style={styles.stepTimerText}>{step.scaledDuration} min</Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Floating SonIA Avatar FAB with Recipe Context */}
      <PressableScale
        style={[styles.chatFab, { bottom: Math.max(20, insets.bottom + 12) }]}
        onPress={() => setChatModalVisible(true)}
        accessibilityRole="button"
        accessibilityLabel="Abrir SonIA con contexto de esta receta"
      >
        <SoniaAvatar size={36} />
      </PressableScale>

      <Modal
        visible={chatModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setChatModalVisible(false)}
      >
        <ChatbotView onClose={() => setChatModalVisible(false)} recipeContext={recipeContext} />
      </Modal>

      <DirectShareModal
        visible={shareModalVisible}
        recipe={recipe}
        onClose={() => setShareModalVisible(false)}
        onShareCodeUpdated={(shareCode) =>
          setRecipe((prev) => (prev ? { ...prev, shareCode } : prev))
        }
      />
    </View>
  );
}

interface GroupedIngredients {
  name: string | null;
  items: ScaledRecipe['scaledIngredients'];
}

function groupedIngredients(ingredients: ScaledRecipe['scaledIngredients']): GroupedIngredients[] {
  const map = new Map<string | null, ScaledRecipe['scaledIngredients']>();
  for (const ing of ingredients) {
    const key = ing.group ?? null;
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(ing);
  }
  return Array.from(map.entries()).map(([name, items]) => ({ name, items }));
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
  },
  headerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.sm,
  },
  backBtnIcon: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primaryDark,
    marginTop: Platform.OS === 'android' ? -2 : 0,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  actionIconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.sm,
  },
  deleteBtn: {
    borderColor: colors.error,
  },
  actionIconText: {
    fontSize: 16,
  },
  notFound: {
    fontSize: fontSize.lg,
    fontFamily: fonts.heading,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  backLinkBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.full,
  },
  backLink: {
    color: colors.white,
    fontWeight: '700',
    fontFamily: fonts.body,
    fontSize: fontSize.sm,
  },
  recipeName: {
    fontSize: fontSize.xxl + 4,
    fontFamily: fonts.display,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.xs,
    textAlign: 'center',
    lineHeight: 34,
  },
  flourish: {
    textAlign: 'center',
    fontSize: 16,
    color: colors.primaryLight,
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  description: {
    fontSize: fontSize.sm + 1,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    fontStyle: 'italic',
    paddingHorizontal: spacing.md,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    marginTop: spacing.md,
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
    height: 28,
    backgroundColor: colors.borderSoft,
  },
  diffBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    marginBottom: 2,
  },
  diffText: {
    fontSize: 11,
    fontWeight: '700',
    fontFamily: fonts.body,
  },
  metaValue: {
    fontSize: fontSize.md + 1,
    fontWeight: '700',
    fontFamily: fonts.heading,
    color: colors.primaryDark,
  },
  metaLabel: {
    fontSize: 11,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    marginTop: 2,
  },
  servingSection: {
    marginTop: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    ...shadows.sm,
  },
  servingHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  sectionSubtitle: {
    fontSize: fontSize.xs + 1,
    fontFamily: fonts.body,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  resetServingLink: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    color: colors.primaryDark,
    fontWeight: '600',
  },
  section: {
    marginTop: spacing.lg + 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm + 2,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sectionBullet: {
    fontSize: 11,
    color: colors.primary,
  },
  sectionTitle: {
    fontSize: fontSize.lg + 1,
    fontFamily: fonts.heading,
    fontWeight: '700',
    color: colors.text,
  },
  checklistHint: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    color: colors.textLight,
    fontStyle: 'italic',
  },
  resetChecklistLink: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    fontWeight: '600',
    color: colors.error,
  },
  groupSection: {
    marginBottom: spacing.sm,
  },
  groupName: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    fontFamily: fonts.body,
    color: colors.primaryDark,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.xs,
    marginTop: spacing.xs,
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    marginBottom: spacing.xs + 2,
  },
  ingredientRowChecked: {
    backgroundColor: colors.surfaceMint,
    borderColor: colors.surfaceSageStrong,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkmarkText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  ingredientName: {
    fontSize: fontSize.sm + 1,
    fontFamily: fonts.body,
    color: colors.text,
    flex: 1,
    marginRight: spacing.sm,
  },
  ingredientNameChecked: {
    color: colors.textLight,
    textDecorationLine: 'line-through',
  },
  optional: {
    color: colors.textLight,
    fontStyle: 'italic',
  },
  ingredientQty: {
    fontSize: fontSize.sm + 1,
    fontWeight: '700',
    fontFamily: fonts.body,
    color: colors.text,
  },
  ingredientQtyScaled: {
    color: colors.primaryDark,
  },
  ingredientQtyChecked: {
    color: colors.textLight,
    textDecorationLine: 'line-through',
  },
  stepCard: {
    flexDirection: 'row',
    marginBottom: spacing.sm + 2,
    gap: spacing.sm + 2,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    ...shadows.sm,
  },
  stepCardCompleted: {
    backgroundColor: colors.surfaceMint,
    borderColor: colors.surfaceSageStrong,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  stepNumberCompleted: {
    backgroundColor: colors.success,
  },
  stepNumberText: {
    color: colors.white,
    fontWeight: '700',
    fontFamily: fonts.body,
    fontSize: fontSize.xs,
  },
  stepNumberCheck: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 13,
  },
  stepContent: {
    flex: 1,
  },
  stepDescription: {
    fontSize: fontSize.sm + 1,
    fontFamily: fonts.body,
    color: colors.text,
    lineHeight: 22,
  },
  stepDescriptionCompleted: {
    color: colors.textSecondary,
  },
  stepTimerPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    marginTop: spacing.xs + 2,
  },
  stepTimerText: {
    fontSize: 11,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  chatFab: {
    position: 'absolute',
    right: 16,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#F6F2E9',
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
    elevation: 8,
  },
});
