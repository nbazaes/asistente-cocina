import { create } from 'zustand';
import type { Recipe, RecipeWithDetails } from '../data/models';
import { useRepositories } from '../data/repositories/RepositoryProvider';
import { CloudSyncService, type ShareResult } from '../services/sync/CloudSyncService';

interface RecipeState {
  recipes: Recipe[];
  loading: boolean;
  error: string | null;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  syncError: string | null;
  loadRecipes: (repo: ReturnType<typeof useRepositories>['recipeRepository']) => Promise<void>;
  getRecipeById: (repo: ReturnType<typeof useRepositories>['recipeRepository'], id: string) => Promise<RecipeWithDetails | null>;
  createRecipe: (
    repo: ReturnType<typeof useRepositories>['recipeRepository'],
    data: Parameters<ReturnType<typeof useRepositories>['recipeRepository']['create']>[0],
    ingredients: Parameters<ReturnType<typeof useRepositories>['recipeRepository']['create']>[1],
    steps: Parameters<ReturnType<typeof useRepositories>['recipeRepository']['create']>[2],
  ) => Promise<RecipeWithDetails>;
  updateRecipe: (
    repo: ReturnType<typeof useRepositories>['recipeRepository'],
    recipe: Parameters<ReturnType<typeof useRepositories>['recipeRepository']['update']>[0],
    ingredients: Parameters<ReturnType<typeof useRepositories>['recipeRepository']['update']>[1],
    steps: Parameters<ReturnType<typeof useRepositories>['recipeRepository']['update']>[2],
  ) => Promise<RecipeWithDetails>;
  deleteRecipe: (repo: ReturnType<typeof useRepositories>['recipeRepository'], id: string) => Promise<void>;
  searchRecipes: (repo: ReturnType<typeof useRepositories>['recipeRepository'], query: string) => Promise<Recipe[]>;
  shareRecipe: (
    recipe: RecipeWithDetails,
    authorName?: string,
    clerkToken?: string | null,
    repo?: ReturnType<typeof useRepositories>['recipeRepository']
  ) => Promise<ShareResult>;
  importRecipe: (
    repo: ReturnType<typeof useRepositories>['recipeRepository'],
    codeOrData: string,
    currentUserId?: string | null,
    clerkToken?: string | null
  ) => Promise<RecipeWithDetails>;
  syncWithCloud: (
    repo: ReturnType<typeof useRepositories>['recipeRepository'],
    userId: string,
    clerkToken?: string | null
  ) => Promise<{ syncedCount: number; errors: number }>;
}

export const useRecipeStore = create<RecipeState>((set) => ({
  recipes: [],
  loading: false,
  error: null,
  isSyncing: false,
  lastSyncedAt: null,
  syncError: null,

  loadRecipes: async (repo) => {
    set({ loading: true, error: null });
    try {
      const recipes = await repo.getAll();
      set({ recipes, loading: false });
    } catch (e) {
      set({ error: (e as Error).message, loading: false });
    }
  },

  getRecipeById: async (repo, id) => {
    set({ loading: true, error: null });
    try {
      const recipe = await repo.getById(id);
      set({ loading: false });
      return recipe;
    } catch (e) {
      set({ error: (e as Error).message, loading: false });
      return null;
    }
  },

  createRecipe: async (repo, data, ingredients, steps) => {
    set({ loading: true, error: null });
    try {
      const recipe = await repo.create(data, ingredients, steps);
      await repo.getAll().then((recipes) => set({ recipes, loading: false }));
      return recipe;
    } catch (e) {
      set({ error: (e as Error).message, loading: false });
      throw e;
    }
  },

  updateRecipe: async (repo, recipe, ingredients, steps) => {
    set({ loading: true, error: null });
    try {
      const updated = await repo.update(recipe, ingredients, steps);
      await repo.getAll().then((recipes) => set({ recipes, loading: false }));
      return updated;
    } catch (e) {
      set({ error: (e as Error).message, loading: false });
      throw e;
    }
  },

  deleteRecipe: async (repo, id) => {
    set({ loading: true, error: null });
    try {
      await repo.delete(id);
      const recipes = await repo.getAll();
      set({ recipes, loading: false });
    } catch (e) {
      set({ error: (e as Error).message, loading: false });
    }
  },

  searchRecipes: async (repo, query) => {
    set({ loading: true, error: null });
    try {
      const results = await repo.search(query);
      set({ loading: false });
      return results;
    } catch (e) {
      set({ error: (e as Error).message, loading: false });
      return [];
    }
  },

  shareRecipe: async (recipe, authorName, clerkToken, repo) => {
    const result = await CloudSyncService.prepareShareRecipe(recipe, authorName, clerkToken);
    if (repo && result.shareCode && result.shareCode !== recipe.shareCode) {
      try {
        await repo.updateShareCode(recipe.id, result.shareCode);
        set((state) => ({
          recipes: state.recipes.map((r) =>
            r.id === recipe.id ? { ...r, shareCode: result.shareCode } : r
          ),
        }));
      } catch (e) {
        console.warn('Could not persist shareCode locally:', e);
      }
    }
    return result;
  },

  importRecipe: async (repo, codeOrData, currentUserId, clerkToken) => {
    set({ loading: true, error: null });
    try {
      const imported = await CloudSyncService.importRecipe(codeOrData, repo, currentUserId, clerkToken);
      const recipes = await repo.getAll();
      set({ recipes, loading: false });
      return imported;
    } catch (e) {
      set({ error: (e as Error).message, loading: false });
      throw e;
    }
  },

  syncWithCloud: async (repo, userId, clerkToken) => {
    if (!userId) return { syncedCount: 0, errors: 0 };
    set({ isSyncing: true, syncError: null });
    try {
      const result = await CloudSyncService.syncWithCloud(repo, userId, clerkToken);
      const recipes = await repo.getAll();
      const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      set({
        recipes,
        isSyncing: false,
        lastSyncedAt: now,
        syncError: result.errors > 0 ? `${result.errors} error(es) en sincronización` : null,
      });
      return result;
    } catch (e) {
      const msg = (e as Error).message;
      set({ isSyncing: false, syncError: msg });
      return { syncedCount: 0, errors: 1 };
    }
  },
}));
