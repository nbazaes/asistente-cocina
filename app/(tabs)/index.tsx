import React, { useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUser } from '@clerk/expo';
import { useRepositories } from '../../src/data/repositories/RepositoryProvider';
import { useRecipeStore } from '../../src/stores/useRecipeStore';
import { RecipeCard } from '../../src/components/recipe/RecipeCard';
import { AppIcon, type AppIconName } from '../../src/components/common/AppIcon';
import { SoniaAvatar } from '../../src/components/common/SoniaAvatar';
import { FadeSlideIn, PressableScale } from '../../src/components/motion';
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

function getTimeContext(): { greeting: string; phrase: string } {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) {
    return {
      greeting: 'Buenos días',
      phrase: '¿Qué preparamos para empezar el día?',
    };
  }
  if (hour >= 12 && hour < 19) {
    return {
      greeting: 'Buenas tardes',
      phrase: 'Tu recetario está listo para hoy.',
    };
  }
  return {
    greeting: 'Buenas noches',
    phrase: 'Ideas prácticas para la cena.',
  };
}

function SectionHeading({
  icon,
  title,
  count,
}: {
  icon: AppIconName;
  title: string;
  count: number;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionTitleRow}>
        <View style={styles.sectionIconPill}>
          <AppIcon name={icon} size="sm" color={colors.primaryDark} />
        </View>
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      <View style={styles.sectionCountBadge}>
        <Text style={[styles.sectionCountText, tabularNums]}>{count}</Text>
      </View>
    </View>
  );
}

export default function DashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { user, isSignedIn } = useUser();
  const { recipeRepository } = useRepositories();
  const { recipes, loading, loadRecipes } = useRecipeStore();

  useEffect(() => {
    loadRecipes(recipeRepository);
  }, [loadRecipes, recipeRepository]);

  const timeCtx = useMemo(() => getTimeContext(), []);

  const suggestions = useMemo(() => {
    if (recipes.length === 0) return [];
    const shuffled = [...recipes].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, 4);
  }, [recipes]);

  const { dishes, sweetItems } = useMemo(() => {
    return {
      dishes: recipes.filter((r) => r.type === 'dish'),
      sweetItems: recipes.filter((r) => r.type === 'dessert' || r.type === 'bakery'),
    };
  }, [recipes]);

  const firstName =
    isSignedIn && user ? user.firstName || user.fullName?.split(' ')[0] || '' : '';

  if (loading) {
    return (
      <View
        style={[
          styles.container,
          { paddingTop: insets.top, justifyContent: 'center', alignItems: 'center' },
        ]}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Greeting Header */}
        <FadeSlideIn delay={0} offsetY={8}>
          <View style={styles.header}>
            <View style={styles.headerTopRow}>
              <View style={styles.headerTextCol}>
                <Text style={styles.greeting} numberOfLines={2}>
                  {timeCtx.greeting}
                  {firstName ? `, ${firstName}` : ''}
                </Text>
                <Text style={styles.subtitle} numberOfLines={2}>{timeCtx.phrase}</Text>
              </View>
              <View style={styles.recipeCounterPill}>
                <AppIcon name="book-outline" size="xs" color={colors.primaryDark} />
                <Text style={[styles.recipeCounterText, tabularNums]}>{recipes.length}</Text>
              </View>
            </View>
          </View>
        </FadeSlideIn>

        {/* Primary Quick Actions — tactile 48dp+ kitchen tiles */}
        <FadeSlideIn delay={60} offsetY={10}>
          <View style={styles.actionsRow}>
            <PressableScale
              style={[styles.actionCard, styles.actionCardPrimary]}
              onPress={() => router.push('/recipe/add')}
              accessibilityRole="button"
              accessibilityLabel="Nueva receta"
            >
              <View style={[styles.actionIconBox, styles.actionIconBoxPrimary]}>
                <AppIcon name="add" size="md" color={colors.white} />
              </View>
              <Text style={[styles.actionLabel, styles.actionLabelPrimary]}>Nueva receta</Text>
            </PressableScale>

            <PressableScale
              style={styles.actionCard}
              onPress={() => router.push('/recipes' as never)}
              accessibilityRole="button"
              accessibilityLabel="Explorar recetario y despensa"
            >
              <View style={styles.actionIconBox}>
                <AppIcon name="basket-outline" size="md" color={colors.primaryDark} />
              </View>
              <Text style={styles.actionLabel}>Recetario y despensa</Text>
            </PressableScale>
          </View>
        </FadeSlideIn>

        {/* Suggestions Shelf */}
        {suggestions.length > 0 && (
          <FadeSlideIn delay={120} offsetY={12}>
            <View style={styles.section}>
              <SectionHeading
                icon="flame-outline"
                title="Sugerencias de hoy"
                count={suggestions.length}
              />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalScroll}
              >
                {suggestions.map((recipe) => (
                  <RecipeCard
                    key={recipe.id}
                    recipe={recipe}
                    onPress={() => router.push(`/recipe/${recipe.id}`)}
                    variant="horizontal"
                  />
                ))}
              </ScrollView>
            </View>
          </FadeSlideIn>
        )}

        {/* Main Dishes Shelf */}
        {dishes.length > 0 && (
          <FadeSlideIn delay={180} offsetY={12}>
            <View style={styles.section}>
              <SectionHeading
                icon="restaurant-outline"
                title="Platos principales"
                count={dishes.length}
              />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalScroll}
              >
                {dishes.slice(0, 6).map((recipe) => (
                  <RecipeCard
                    key={recipe.id}
                    recipe={recipe}
                    onPress={() => router.push(`/recipe/${recipe.id}`)}
                    variant="horizontal"
                  />
                ))}
              </ScrollView>
            </View>
          </FadeSlideIn>
        )}

        {/* Desserts & Bakery Shelf */}
        {sweetItems.length > 0 && (
          <FadeSlideIn delay={240} offsetY={12}>
            <View style={styles.section}>
              <SectionHeading
                icon="ice-cream-outline"
                title="Postres y horneado"
                count={sweetItems.length}
              />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalScroll}
              >
                {sweetItems.slice(0, 6).map((recipe) => (
                  <RecipeCard
                    key={recipe.id}
                    recipe={recipe}
                    onPress={() => router.push(`/recipe/${recipe.id}`)}
                    variant="horizontal"
                  />
                ))}
              </ScrollView>
            </View>
          </FadeSlideIn>
        )}

        {/* Empty State */}
        {recipes.length === 0 && (
          <FadeSlideIn delay={100}>
            <View style={styles.emptyState}>
              <View style={styles.emptyIconCircle}>
                <AppIcon name="book-outline" size="xl" color={colors.primaryDark} />
              </View>
              <Text style={styles.emptyTitle}>Tu recetario está vacío</Text>
              <Text style={styles.emptyText}>
                Crea tu primera ficha o importa una receta desde un enlace o foto.
              </Text>
              <PressableScale
                style={styles.addButton}
                onPress={() => router.push('/recipe/add')}
              >
                <AppIcon name="add" size="sm" color={colors.white} />
                <Text style={styles.addButtonText}>Crear primera receta</Text>
              </PressableScale>
            </View>
          </FadeSlideIn>
        )}

        <View style={{ height: 88 }} />
      </ScrollView>

      {/* Floating SonIA Avatar FAB */}
      <PressableScale
        style={styles.chatFab}
        onPress={() => router.push('/chatbot')}
        accessibilityRole="button"
        accessibilityLabel="Abrir SonIA"
      >
        <SoniaAvatar size={36} />
      </PressableScale>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  header: {
    marginBottom: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  headerTextCol: {
    flex: 1,
  },
  greeting: {
    fontSize: fontSize.xxl,
    fontFamily: fonts.display,
    color: colors.text,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: fontSize.sm + 1,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    marginTop: 4,
    lineHeight: 20,
  },
  recipeCounterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surfaceMint,
    borderWidth: 1,
    borderColor: colors.surfaceSageStrong,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs + 2,
    marginTop: 4,
  },
  recipeCounterText: {
    fontSize: fontSize.xs + 1,
    fontFamily: fonts.body,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
    marginBottom: spacing.xl,
  },
  actionCard: {
    flex: 1,
    minHeight: 84,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm + 4,
    justifyContent: 'space-between',
    ...shadows.sm,
  },
  actionCardPrimary: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryDark,
  },
  actionIconBox: {
    width: 34,
    height: 34,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.surfaceMint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionIconBoxPrimary: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  actionLabel: {
    fontSize: fontSize.xs + 1,
    fontFamily: fonts.heading,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.sm,
  },
  actionLabelPrimary: {
    color: colors.white,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm + 4,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sectionIconPill: {
    width: 28,
    height: 28,
    borderRadius: borderRadius.xs,
    backgroundColor: colors.surfaceMint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontFamily: fonts.heading,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: -0.2,
  },
  sectionCountBadge: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: borderRadius.xs,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  sectionCountText: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  horizontalScroll: {
    paddingRight: spacing.md,
    paddingBottom: spacing.xs,
  },
  emptyState: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    marginTop: spacing.md,
    ...shadows.sm,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.surfaceMint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  emptyTitle: {
    fontSize: fontSize.lg,
    fontFamily: fonts.heading,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  emptyText: {
    fontSize: fontSize.sm,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 4,
    ...shadows.sm,
  },
  addButtonText: {
    fontSize: fontSize.sm + 1,
    fontFamily: fonts.body,
    fontWeight: '700',
    color: colors.white,
  },
  chatFab: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#F6F2E9',
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
});
