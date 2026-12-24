import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRepositories } from '../../src/data/repositories/RepositoryProvider';
import { useRecipeStore } from '../../src/stores/useRecipeStore';
import { RecipeCard } from '../../src/components/recipe/RecipeCard';
import { DirectImportModal } from '../../src/components/recipe/DirectImportModal';
import { matchingService, type MatchResult } from '../../src/services/MatchingService';
import type { UserPantryItem, Recipe, Ingredient } from '../../src/data/models';
import { Ionicons } from '@expo/vector-icons';
import { AppIcon } from '../../src/components/common/AppIcon';
import { AnimatedProgressBar, PressableScale } from '../../src/components/motion';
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

const TYPE_FILTERS: Array<{ key: string; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { key: 'all', label: 'Todos', icon: 'grid-outline' },
  { key: 'dish', label: 'Platos', icon: 'restaurant-outline' },
  { key: 'dessert', label: 'Postres', icon: 'ice-cream-outline' },
  { key: 'bakery', label: 'Horneado', icon: 'nutrition-outline' },
  { key: 'drink', label: 'Bebidas', icon: 'wine-outline' },
];

const COMMON_INGREDIENTS = [
  'harina de trigo', 'huevos', 'leche entera', 'azúcar', 'mantequilla',
  'aceite de oliva', 'sal', 'patatas', 'cebolla', 'ajo',
  'tomates maduros', 'pechuga de pollo', 'arroz basmati', 'chocolate negro',
  'manzanas', 'canela en polvo', 'leche de coco', 'nueces',
  'pepino', 'pimiento verde', 'arroz redondo', 'curry en polvo',
  'vainilla', 'queso crema', 'fresas', 'nata para montar',
];

const SEARCH_MODES: Array<{ key: 'name' | 'categories' | 'ingredients'; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { key: 'name', label: 'Nombre', icon: 'search-outline' },
  { key: 'categories', label: 'Categorías', icon: 'grid-outline' },
  { key: 'ingredients', label: 'Despensa', icon: 'basket-outline' },
];

type SearchMode = typeof SEARCH_MODES[number]['key'];

export default function RecipesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { recipeRepository, pantryRepository } = useRepositories();
  const { recipes, loading, loadRecipes } = useRecipeStore();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [searchMode, setSearchMode] = useState<SearchMode>('name');
  const [importModalVisible, setImportModalVisible] = useState(false);

  const [pantry, setPantry] = useState<UserPantryItem[]>([]);
  const [ingredientResults, setIngredientResults] = useState<MatchResult[]>([]);
  const [showIngredientResults, setShowIngredientResults] = useState(false);
  const [ingredientSearching, setIngredientSearching] = useState(false);

  useEffect(() => {
    loadRecipes(recipeRepository);
    pantryRepository.getAll().then(setPantry);
  }, []);

  const pantryNames = pantry.map((p) => p.ingredientName);

  const toggleIngredient = useCallback(
    async (name: string) => {
      const existing = pantry.find((p) => p.ingredientName === name.toLowerCase());
      if (existing) {
        await pantryRepository.remove(existing.id);
      } else {
        await pantryRepository.add(name);
      }
      const updated = await pantryRepository.getAll();
      setPantry(updated);
    },
    [pantry, pantryRepository],
  );

  const clearPantry = useCallback(async () => {
    for (const item of pantry) {
      await pantryRepository.remove(item.id);
    }
    setPantry([]);
  }, [pantry, pantryRepository]);

  const handleIngredientSearch = useCallback(async () => {
    if (pantry.length === 0 || ingredientSearching) return;
    setIngredientSearching(true);
    const fullRecipes: { recipe: Recipe; ingredients: Ingredient[] }[] = [];
    for (const recipe of recipes) {
      const detail = await recipeRepository.getById(recipe.id);
      if (detail) {
        fullRecipes.push({ recipe, ingredients: detail.ingredients });
      }
    }
    const matches = matchingService.matchByIngredients(fullRecipes, pantry);
    setIngredientResults(matches);
    setShowIngredientResults(true);
    setIngredientSearching(false);
  }, [recipes, pantry, recipeRepository]);

  const handleModeChange = (mode: SearchMode) => {
    setSearchMode(mode);
    if (mode !== 'ingredients') {
      setShowIngredientResults(false);
    }
  };

  const filtered = recipes.filter((r) => {
    const matchesSearch = r.name.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'all' || r.type === filter;
    return matchesSearch && matchesFilter;
  });

  const inIngredientMode = searchMode === 'ingredients';

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>Mis recetas</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>{recipes.length}</Text>
          </View>
        </View>
        <View style={styles.headerButtons}>
          <TouchableOpacity
            style={styles.importBtn}
            onPress={() => setImportModalVisible(true)}
            activeOpacity={0.8}
            hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
          >
            <Ionicons name="cloud-download-outline" size={15} color={colors.primaryDark} />
            <Text style={styles.importBtnText}>Importar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => router.push('/recipe/add')}
            activeOpacity={0.8}
            hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
          >
            <Ionicons name="add" size={16} color={colors.white} />
            <Text style={styles.addBtnText}>Nueva</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Segmented Mode Selector */}
      <View style={styles.segmentedControlContainer}>
        <View style={styles.segmentedControl}>
          {SEARCH_MODES.map((mode) => {
            const active = searchMode === mode.key;
            return (
              <TouchableOpacity
                key={mode.key}
                style={[styles.segment, active && styles.segmentActive]}
                onPress={() => handleModeChange(mode.key)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={mode.icon}
                  size={15}
                  color={active ? colors.white : colors.textSecondary}
                  style={styles.segmentIcon}
                />
                <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                  {mode.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Name Search Mode */}
      {searchMode === 'name' && (
        <View style={styles.searchContainer}>
          <View style={styles.searchInputWrapper}>
            <Ionicons name="search-outline" size={16} color={colors.textLight} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar por nombre de receta..."
              placeholderTextColor={colors.textLight}
              value={search}
              onChangeText={setSearch}
            />
            {search.length > 0 && (
              <TouchableOpacity
                onPress={() => setSearch('')}
                style={styles.searchClearBtn}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close-circle" size={18} color={colors.textLight} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Category Filter Mode */}
      {searchMode === 'categories' && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterRow}
          contentContainerStyle={styles.filterContent}
        >
          {TYPE_FILTERS.map((f) => {
            const active = filter === f.key;
            const count =
              f.key === 'all'
                ? recipes.length
                : recipes.filter((r) => r.type === f.key).length;
            return (
              <TouchableOpacity
                key={f.key}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setFilter(f.key)}
                activeOpacity={0.75}
              >
                <Ionicons
                  name={f.icon}
                  size={14}
                  color={active ? colors.white : colors.textSecondary}
                  style={styles.filterChipIcon}
                />
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                  {f.label}
                </Text>
                <View style={[styles.chipCountBadge, active && styles.chipCountBadgeActive]}>
                  <Text style={[styles.chipCountText, active && styles.chipCountTextActive]}>
                    {count}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {/* Pantry Ingredient Matching Mode */}
      {inIngredientMode && !showIngredientResults && (
        <ScrollView
          style={styles.pantryScrollView}
          contentContainerStyle={[styles.pantryScrollContent, { paddingBottom: 110 + insets.bottom }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Selected Ingredients Section */}
          <View style={styles.pantrySelectionCard}>
            <View style={styles.pantryHeaderRow}>
              <View style={styles.sectionHeaderInner}>
                <AppIcon name="basket-outline" size="sm" color={colors.primaryDark} />
                <Text style={styles.sectionLabel}>
                  {pantry.length > 0
                    ? `Ingredientes seleccionados (${pantry.length})`
                    : 'Selecciona lo que tienes a mano'}
                </Text>
              </View>
              {pantry.length > 0 && (
                <TouchableOpacity onPress={clearPantry} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Text style={styles.clearLink}>Limpiar</Text>
                </TouchableOpacity>
              )}
            </View>

            {pantry.length === 0 ? (
              <Text style={styles.pantryHint}>
                Toca los ingredientes abajo para añadirlos a tu despensa y encontrar recetas que puedes cocinar ahora mismo.
              </Text>
            ) : (
              <View style={styles.selectedPillsContainer}>
                {pantry.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    style={styles.selectedChip}
                    onPress={() => toggleIngredient(item.ingredientName)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.selectedChipText}>{item.ingredientName}</Text>
                    <Ionicons name="close" size={13} color="rgba(255,255,255,0.85)" style={{ marginLeft: 3 }} />
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Common Ingredients Grid */}
          <View style={styles.commonSection}>
            <View style={styles.sectionHeader}>
              <AppIcon name="leaf-outline" size="sm" color={colors.primaryDark} />
              <Text style={styles.sectionLabel}>Ingredientes comunes</Text>
            </View>

            <View style={styles.ingredientGrid}>
              {COMMON_INGREDIENTS.map((name) => {
                const selected = pantryNames.includes(name.toLowerCase());
                return (
                  <TouchableOpacity
                    key={name}
                    style={[styles.ingredientChip, selected && styles.ingredientChipSelected]}
                    onPress={() => toggleIngredient(name)}
                    activeOpacity={0.7}
                  >
                    {selected && <Ionicons name="checkmark" size={13} color={colors.primaryDark} style={{ marginRight: 4 }} />}
                    <Text
                      style={[
                        styles.ingredientChipText,
                        selected && styles.ingredientChipTextSelected,
                      ]}
                    >
                      {name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </ScrollView>
      )}

      {/* Floating Bottom Bar in Ingredient Mode */}
      {inIngredientMode && !showIngredientResults && (
        <View style={[styles.bottomBar, { paddingBottom: Math.max(spacing.md, insets.bottom + 8) }]}>
          {ingredientSearching ? (
            <View style={[styles.searchBtn, { justifyContent: 'center', alignItems: 'center' }]}>
              <ActivityIndicator size="small" color={colors.white} />
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.searchBtn, pantry.length === 0 && styles.searchBtnDisabled]}
              onPress={handleIngredientSearch}
              disabled={pantry.length === 0}
              activeOpacity={0.85}
            >
              <Text style={styles.searchBtnText}>
                {pantry.length === 0
                  ? 'Elige ingredientes para buscar'
                  : `Buscar recetas (${pantry.length} ingredientes)`}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Ingredient Match Results View */}
      {inIngredientMode && showIngredientResults && (
        <View style={styles.resultsContainer}>
          <View style={styles.resultsHeader}>
            <View style={styles.sectionTitleRow}>
              <AppIcon name="sparkles-outline" size="sm" color={colors.primaryDark} />
              <Text style={styles.sectionTitle}>
                {ingredientResults.length}{' '}
                {ingredientResults.length === 1 ? 'coincidencia' : 'coincidencias'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowIngredientResults(false)}
              style={styles.changeSelectionBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <AppIcon name="arrow-back" size="xs" color={colors.primaryDark} />
                <Text style={styles.backLink}>Ajustar despensa</Text>
              </View>
            </TouchableOpacity>
          </View>

          {ingredientResults.length === 0 ? (
            <View style={styles.center}>
              <View style={styles.emptyIconCircle}>
                <AppIcon name="search-outline" size="xl" color={colors.primaryDark} />
              </View>
              <Text style={styles.emptyTitle}>Sin coincidencias exactas</Text>
              <Text style={styles.emptyText}>
                Prueba agregando más ingredientes comunes como harina, huevos o leche.
              </Text>
              <TouchableOpacity
                style={styles.emptyBtn}
                onPress={() => setShowIngredientResults(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.emptyBtnText}>Volver a la selección</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <FlatList
              data={ingredientResults}
              keyExtractor={(item) => item.recipe.id}
              contentContainerStyle={[styles.resultsList, { paddingBottom: 40 + insets.bottom }]}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => {
                const isFullMatch = item.matchPercentage === 100;
                return (
                  <PressableScale
                    style={styles.resultCard}
                    onPress={() => router.push(`/recipe/${item.recipe.id}`)}
                  >
                    <View style={styles.resultTopRow}>
                      <Text style={styles.resultName} numberOfLines={2}>{item.recipe.name}</Text>
                      <View
                        style={[
                          styles.matchPercentageBadge,
                          {
                            backgroundColor: isFullMatch ? colors.successBg : colors.warningBg,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.matchPercentageText,
                            tabularNums,
                            { color: isFullMatch ? colors.success : colors.warning },
                          ]}
                        >
                          {item.matchPercentage}%
                        </Text>
                      </View>
                    </View>

                    {/* Animated Match Bar */}
                    <AnimatedProgressBar
                      progress={item.matchPercentage / 100}
                      height={7}
                      fillColor={isFullMatch ? colors.primary : colors.accent}
                      style={{ marginBottom: spacing.sm }}
                    />

                    {/* Matching Ingredients list */}
                    {item.matchingIngredients.length > 0 && (
                      <View style={styles.ingredientBreakdownRow}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                          <AppIcon name="checkmark-circle" size="xs" color={colors.success} />
                          <Text style={styles.tagLabel}>Tienes: </Text>
                        </View>
                        <View style={styles.tagsContainer}>
                          {item.matchingIngredients.map((ing, i) => (
                            <View key={i} style={styles.matchTagPill}>
                              <Text style={styles.matchTagText}>{ing}</Text>
                            </View>
                          ))}
                        </View>
                      </View>
                    )}

                    {/* Missing Ingredients list */}
                    {item.missingIngredients.length > 0 && (
                      <View style={styles.ingredientBreakdownRow}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                          <AppIcon name="add-circle-outline" size="xs" color={colors.warning} />
                          <Text style={styles.missingTagLabel}>Te falta: </Text>
                        </View>
                        <View style={styles.tagsContainer}>
                          {item.missingIngredients.map((ing, i) => (
                            <View key={i} style={styles.missingTagPill}>
                              <Text style={styles.missingTagText}>{ing}</Text>
                            </View>
                          ))}
                        </View>
                      </View>
                    )}
                  </PressableScale>
                );
              }}
            />
          )}
        </View>
      )}

      {/* Grid of Normal Filtered Recipes */}
      {!inIngredientMode && (
        loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : filtered.length === 0 ? (
          <View style={styles.center}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="reader-outline" size={32} color={colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>
              {search ? 'Sin coincidencias' : 'Sin recetas aún'}
            </Text>
            <Text style={styles.emptyText}>
              {search
                ? `No encontramos recetas que coincidan con "${search}"`
                : 'Crea tu primera receta o impórtala desde la web'}
            </Text>
            {!search && (
              <TouchableOpacity
                style={styles.emptyBtn}
                onPress={() => router.push('/recipe/add')}
                activeOpacity={0.8}
              >
                <Text style={styles.emptyBtnText}>Añadir receta</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={[styles.grid, { paddingBottom: 40 + insets.bottom }]}
            showsVerticalScrollIndicator={false}
          >
            {filtered.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                onPress={() => router.push(`/recipe/${recipe.id}`)}
                variant="vertical"
              />
            ))}
          </ScrollView>
        )
      )}

      <DirectImportModal
        visible={importModalVisible}
        onClose={() => setImportModalVisible(false)}
        onImportSuccess={() => loadRecipes(recipeRepository)}
      />
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs + 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
    marginRight: spacing.xs,
  },
  title: {
    fontSize: fontSize.xl + 2,
    fontFamily: fonts.display,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: -0.3,
  },
  countBadge: {
    backgroundColor: colors.surfaceMint,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(74, 124, 89, 0.15)',
  },
  countBadgeText: {
    fontSize: 11,
    fontFamily: fonts.body,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  importBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    height: 36,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    paddingHorizontal: spacing.sm + 4,
    borderRadius: borderRadius.full,
    ...shadows.sm,
  },
  importBtnIcon: {
    fontSize: 12,
  },
  importBtnText: {
    color: colors.primaryDark,
    fontWeight: '600',
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    height: 36,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.sm + 5,
    borderRadius: borderRadius.full,
    ...shadows.sm,
  },
  addBtnIcon: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  addBtnText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
  },

  segmentedControlContainer: {
    paddingHorizontal: spacing.md,
    marginTop: spacing.sm,
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    padding: 3,
    ...shadows.sm,
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.md - 2,
  },
  segmentActive: {
    backgroundColor: colors.primary,
    ...shadows.sm,
  },
  segmentIcon: {
    fontSize: 13,
  },
  segmentIconActive: {},
  segmentText: {
    fontSize: fontSize.xs + 1,
    fontWeight: '600',
    fontFamily: fonts.body,
    color: colors.textSecondary,
  },
  segmentTextActive: {
    color: colors.white,
    fontWeight: '700',
  },

  searchContainer: {
    paddingHorizontal: spacing.md,
    marginTop: spacing.sm + 2,
  },
  searchInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    ...shadows.sm,
  },
  searchIcon: {
    fontSize: 14,
    marginRight: spacing.xs,
  },
  searchInput: {
    flex: 1,
    paddingVertical: spacing.sm + 4,
    fontSize: fontSize.sm + 1,
    fontFamily: fonts.body,
    color: colors.text,
  },
  searchClearBtn: {
    padding: spacing.xs,
  },
  searchClearText: {
    fontSize: 14,
    color: colors.textLight,
    fontWeight: '700',
  },

  filterRow: {
    marginTop: spacing.sm + 2,
    maxHeight: 46,
  },
  filterContent: {
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
    alignItems: 'center',
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm - 1,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    ...shadows.sm,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipIcon: {
    fontSize: 13,
  },
  filterChipText: {
    fontSize: fontSize.xs + 1,
    color: colors.textSecondary,
    fontWeight: '600',
    fontFamily: fonts.body,
  },
  filterChipTextActive: {
    color: colors.white,
    fontWeight: '700',
  },
  chipCountBadge: {
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: borderRadius.full,
  },
  chipCountBadgeActive: {
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  chipCountText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  chipCountTextActive: {
    color: colors.white,
  },

  pantryScrollView: {
    flex: 1,
    marginTop: spacing.sm,
  },
  pantryScrollContent: {
    paddingHorizontal: spacing.md,
  },
  pantrySelectionCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    ...shadows.sm,
    marginBottom: spacing.md,
  },
  pantryHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  sectionHeaderInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  sectionBullet: {
    fontSize: 11,
    color: colors.primary,
  },
  sectionLabel: {
    fontSize: fontSize.sm,
    fontWeight: '700',
    fontFamily: fonts.body,
    color: colors.text,
  },
  clearLink: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    fontWeight: '600',
    color: colors.error,
  },
  pantryHint: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    color: colors.textSecondary,
    lineHeight: 18,
    marginTop: spacing.xs,
  },
  selectedPillsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
    marginTop: spacing.sm,
  },
  selectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.full,
  },
  selectedChipText: {
    color: colors.white,
    fontSize: fontSize.xs,
    fontWeight: '600',
    fontFamily: fonts.body,
  },
  selectedChipRemove: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: fontSize.xs,
    marginLeft: 3,
  },

  commonSection: {
    marginBottom: spacing.lg,
  },
  ingredientGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
  ingredientChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm - 2,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  ingredientChipSelected: {
    backgroundColor: colors.surfaceMint,
    borderColor: colors.primary,
  },
  ingredientChipCheck: {
    color: colors.primaryDark,
    fontSize: 11,
    fontWeight: '700',
  },
  ingredientChipText: {
    fontSize: fontSize.xs,
    fontFamily: fonts.body,
    color: colors.text,
  },
  ingredientChipTextSelected: {
    color: colors.primaryDark,
    fontWeight: '700',
  },

  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
    ...shadows.md,
  },
  searchBtn: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    ...shadows.sm,
  },
  searchBtnDisabled: {
    opacity: 0.5,
  },
  searchBtnText: {
    color: colors.white,
    fontWeight: '700',
    fontFamily: fonts.body,
    fontSize: fontSize.sm + 1,
  },

  resultsContainer: {
    flex: 1,
    marginTop: spacing.sm,
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xs,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: fontSize.md + 1,
    fontFamily: fonts.heading,
    fontWeight: '700',
    color: colors.text,
  },
  changeSelectionBtn: {
    paddingVertical: spacing.xs,
  },
  backLink: {
    color: colors.primaryDark,
    fontWeight: '700',
    fontFamily: fonts.body,
    fontSize: fontSize.xs + 1,
  },
  resultsList: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  resultCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    ...shadows.sm,
  },
  resultTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resultName: {
    fontSize: fontSize.md,
    fontWeight: '700',
    fontFamily: fonts.heading,
    color: colors.text,
    flex: 1,
    marginRight: spacing.sm,
  },
  matchPercentageBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
  },
  matchPercentageText: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    fontFamily: fonts.body,
  },
  matchBar: {
    height: 6,
    backgroundColor: colors.borderSoft,
    borderRadius: 3,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
    overflow: 'hidden',
  },
  matchFill: {
    height: '100%',
    borderRadius: 3,
  },
  ingredientBreakdownRow: {
    marginTop: 4,
  },
  tagLabel: {
    fontSize: 11,
    fontWeight: '700',
    fontFamily: fonts.body,
    color: colors.success,
    marginBottom: 3,
  },
  missingTagLabel: {
    fontSize: 11,
    fontWeight: '700',
    fontFamily: fonts.body,
    color: colors.error,
    marginTop: 4,
    marginBottom: 3,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  matchTagPill: {
    backgroundColor: colors.successBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  matchTagText: {
    fontSize: 11,
    fontFamily: fonts.body,
    color: colors.success,
    fontWeight: '600',
  },
  missingTagPill: {
    backgroundColor: colors.errorBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  missingTagText: {
    fontSize: 11,
    fontFamily: fonts.body,
    color: colors.error,
    fontWeight: '600',
  },

  grid: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm + 2,
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  emptyIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.surfaceButter,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  emptyIcon: {
    fontSize: 32,
  },
  emptyTitle: {
    fontSize: fontSize.lg,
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
  emptyBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 4,
    borderRadius: borderRadius.full,
    ...shadows.sm,
  },
  emptyBtnText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: fontSize.sm,
    fontFamily: fonts.body,
  },
});
