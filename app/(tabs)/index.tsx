import React, { useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUser } from '@clerk/expo';
import { useRepositories } from '../../src/data/repositories/RepositoryProvider';
import { useRecipeStore } from '../../src/stores/useRecipeStore';
import { RecipeCard } from '../../src/components/recipe/RecipeCard';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, fontSize, borderRadius, shadows, fonts } from '../../src/theme';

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
      phrase: 'El aroma de la cocina te espera',
    };
  }
  return {
    greeting: 'Buenas noches',
    phrase: 'Cenas ligeras y deliciosas para hoy',
  };
}

export default function DashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, isSignedIn } = useUser();
  const { recipeRepository } = useRepositories();
  const { recipes, loading, loadRecipes } = useRecipeStore();

  useEffect(() => {
    loadRecipes(recipeRepository);
  }, []);

  const timeCtx = useMemo(() => getTimeContext(), []);

  const suggestions = useMemo(() => {
    if (recipes.length === 0) return [];
    const shuffled = [...recipes].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, 4);
  }, [recipes]);

  const { dishes, desserts, bakery } = useMemo(() => {
    return {
      dishes: recipes.filter((r) => r.type === 'dish'),
      desserts: recipes.filter((r) => r.type === 'dessert' || r.type === 'bakery'),
      bakery: recipes.filter((r) => r.type === 'bakery'),
    };
  }, [recipes]);

  const firstName = isSignedIn && user ? (user.firstName || user.fullName?.split(' ')[0] || '') : '';

  if (loading) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header / Hero */}
        <View style={styles.header}>
          <Text style={styles.flourish}>✦</Text>
          <Text style={styles.greeting}>
            {timeCtx.greeting}{firstName ? `, ${firstName}` : ''}
          </Text>
          <Text style={styles.subtitle}>{timeCtx.phrase}</Text>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerDot}>•</Text>
            <View style={styles.dividerLine} />
          </View>
        </View>

        {/* Quick actions */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: colors.primary }]}
            onPress={() => router.push('/recipe/add')}
            activeOpacity={0.85}
          >
            <View style={styles.actionIconCircle}>
              <Ionicons name="add" size={20} color={colors.primaryDark} />
            </View>
            <Text style={styles.actionLabel}>Nueva{'\n'}Receta</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: colors.secondary }]}
            onPress={() => router.push('/recipes' as any)}
            activeOpacity={0.85}
          >
            <View style={styles.actionIconCircle}>
              <Ionicons name="restaurant-outline" size={18} color={colors.secondary} />
            </View>
            <Text style={styles.actionLabel}>¡A{'\n'}Cocinar!</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: colors.lavender }]}
            onPress={() => router.push('/chatbot')}
            activeOpacity={0.85}
          >
            <View style={styles.actionIconCircle}>
              <Ionicons name="sparkles" size={17} color={colors.lavender} />
            </View>
            <Text style={styles.actionLabel}>Chef{'\n'}IA</Text>
          </TouchableOpacity>
        </View>

        {/* Suggestions Section */}
        {suggestions.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <Text style={styles.sectionBullet}>◆</Text>
                <Text style={styles.sectionTitle}>Sugerencias del día</Text>
              </View>
              <Text style={styles.sectionCountPill}>{suggestions.length}</Text>
            </View>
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
        )}

        {/* Main Dishes Section */}
        {dishes.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <Text style={styles.sectionBullet}>◆</Text>
                <Text style={styles.sectionTitle}>Platos principales</Text>
              </View>
              <Text style={styles.sectionCountPill}>{dishes.length}</Text>
            </View>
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
        )}

        {/* Desserts & Bakery Section */}
        {(desserts.length > 0 || bakery.length > 0) && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <Text style={styles.sectionBullet}>◆</Text>
                <Text style={styles.sectionTitle}>Postres & repostería</Text>
              </View>
              <Text style={styles.sectionCountPill}>{[...desserts, ...bakery].length}</Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalScroll}
            >
              {[...desserts, ...bakery].slice(0, 6).map((recipe) => (
                <RecipeCard
                  key={recipe.id}
                  recipe={recipe}
                  onPress={() => router.push(`/recipe/${recipe.id}`)}
                  variant="horizontal"
                />
              ))}
            </ScrollView>
          </View>
        )}

        {/* Empty State */}
        {recipes.length === 0 && (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="book-outline" size={32} color={colors.primaryDark} />
            </View>
            <Text style={styles.emptyTitle}>Tu recetario está vacío</Text>
            <Text style={styles.emptyText}>Crea o importa tu primera receta y empieza a cocinar</Text>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => router.push('/recipe/add')}
              activeOpacity={0.85}
            >
              <Text style={styles.addButtonText}>Crear mi primera receta</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  flourish: {
    textAlign: 'center',
    fontSize: 18,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  greeting: {
    fontSize: fontSize.xxl + 2,
    fontFamily: fonts.display,
    color: colors.text,
    textAlign: 'center',
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  subtitle: {
    fontSize: fontSize.md,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    textAlign: 'center',
    fontStyle: 'italic',
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  dividerLine: {
    width: 48,
    height: 1,
    backgroundColor: colors.borderSoft,
  },
  dividerDot: {
    color: colors.primaryLight,
    fontSize: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  actionCard: {
    flex: 1,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs + 2,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 100,
    ...shadows.md,
  },
  actionIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.22)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionIcon: {
    fontSize: 20,
    color: colors.white,
    fontWeight: '700',
  },
  actionLabel: {
    fontSize: fontSize.xs + 1,
    fontWeight: '700',
    fontFamily: fonts.body,
    color: colors.white,
    textAlign: 'center',
    lineHeight: 16,
  },
  section: {
    marginBottom: spacing.lg + 4,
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
    fontSize: fontSize.lg,
    fontFamily: fonts.heading,
    fontWeight: '700',
    color: colors.text,
  },
  sectionCountPill: {
    fontSize: 11,
    fontFamily: fonts.body,
    fontWeight: '700',
    color: colors.textSecondary,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  horizontalScroll: {
    gap: spacing.sm,
    paddingRight: spacing.md,
    paddingVertical: 4,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    paddingHorizontal: spacing.lg,
    marginTop: spacing.md,
    ...shadows.sm,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.surfaceButter,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  emptyIcon: {
    fontSize: 36,
  },
  emptyTitle: {
    fontSize: fontSize.lg + 2,
    fontFamily: fonts.heading,
    color: colors.text,
    fontWeight: '700',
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
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm + 4,
    borderRadius: borderRadius.full,
    ...shadows.sm,
  },
  addButtonText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: fontSize.sm + 1,
    fontFamily: fonts.body,
  },
});
