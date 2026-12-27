import { eq, like, isNull, and } from 'drizzle-orm';
import { db } from '../../database';
import { recipes, ingredients, steps, syncQueue } from '../../database/schema';
import type { IRecipeRepository } from '../interfaces/IRecipeRepository';
import type { Recipe, RecipeWithDetails, Ingredient, Step, SyncQueueItem } from '../../models';
import { generateId } from './helpers';

function mapRecipe(row: typeof recipes.$inferSelect): Recipe {
  return {
    id: row.id,
    userId: row.userId,
    name: row.name,
    description: row.description,
    imageUri: row.imageUri,
    baseServings: row.baseServings,
    prepTime: row.prepTime,
    cookTime: row.cookTime,
    difficulty: row.difficulty as Recipe['difficulty'],
    type: row.type as Recipe['type'],
    tags: JSON.parse(row.tags),
    shareCode: row.shareCode,
    version: row.version,
    syncStatus: (row.syncStatus || 'synced') as Recipe['syncStatus'],
    deletedAt: row.deletedAt,
    lastSyncedAt: row.lastSyncedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapIngredient(row: typeof ingredients.$inferSelect): Ingredient {
  return {
    id: row.id,
    recipeId: row.recipeId,
    name: row.name,
    quantity: row.quantity,
    unit: row.unit,
    optional: row.optional === 1,
    group: row.group,
    scalable: row.scalable === 1,
  };
}

function mapStep(row: typeof steps.$inferSelect): Step {
  return {
    id: row.id,
    recipeId: row.recipeId,
    order: row.order,
    description: row.description,
    durationMinutes: row.durationMinutes,
    isTimeDependent: row.isTimeDependent === 1,
  };
}

export class LocalRecipeRepository implements IRecipeRepository {
  async getAll(): Promise<Recipe[]> {
    const rows = await db
      .select()
      .from(recipes)
      .where(isNull(recipes.deletedAt))
      .orderBy(recipes.updatedAt);
    return rows.map(mapRecipe);
  }

  async getById(id: string): Promise<RecipeWithDetails | null> {
    const recipeRows = await db
      .select()
      .from(recipes)
      .where(and(eq(recipes.id, id), isNull(recipes.deletedAt)))
      .limit(1);
    if (recipeRows.length === 0) return null;

    const ingredientRows = await db
      .select()
      .from(ingredients)
      .where(eq(ingredients.recipeId, id))
      .orderBy(ingredients.group);
    const stepRows = await db
      .select()
      .from(steps)
      .where(eq(steps.recipeId, id))
      .orderBy(steps.order);

    return {
      ...mapRecipe(recipeRows[0]),
      ingredients: ingredientRows.map(mapIngredient),
      steps: stepRows.map(mapStep),
    };
  }

  async create(
    recipe: Omit<Recipe, 'id' | 'createdAt' | 'updatedAt'>,
    recipeIngredients: Omit<Ingredient, 'id' | 'recipeId'>[],
    recipeSteps: Omit<Step, 'id' | 'recipeId'>[],
  ): Promise<RecipeWithDetails> {
    const now = new Date().toISOString();
    const recipeId = generateId();

    await db.insert(recipes).values({
      id: recipeId,
      userId: recipe.userId ?? null,
      name: recipe.name,
      description: recipe.description,
      imageUri: recipe.imageUri,
      baseServings: recipe.baseServings,
      prepTime: recipe.prepTime,
      cookTime: recipe.cookTime,
      difficulty: recipe.difficulty,
      type: recipe.type,
      tags: JSON.stringify(recipe.tags),
      shareCode: recipe.shareCode ?? null,
      version: 1,
      syncStatus: 'pending_insert',
      deletedAt: null,
      lastSyncedAt: null,
      createdAt: now,
      updatedAt: now,
    });

    const mappedIngredients: Ingredient[] = [];
    for (const ing of recipeIngredients) {
      const ingId = generateId();
      await db.insert(ingredients).values({
        id: ingId,
        recipeId: recipeId,
        name: ing.name,
        quantity: ing.quantity,
        unit: ing.unit,
        optional: ing.optional ? 1 : 0,
        group: ing.group,
        scalable: ing.scalable ? 1 : 0,
      });
      mappedIngredients.push({ ...ing, id: ingId, recipeId });
    }

    const mappedSteps: Step[] = [];
    for (const step of recipeSteps) {
      const stepId = generateId();
      await db.insert(steps).values({
        id: stepId,
        recipeId: recipeId,
        order: step.order,
        description: step.description,
        durationMinutes: step.durationMinutes,
        isTimeDependent: step.isTimeDependent ? 1 : 0,
      });
      mappedSteps.push({ ...step, id: stepId, recipeId });
    }

    const createdRecipeWithDetails: RecipeWithDetails = {
      ...recipe,
      id: recipeId,
      createdAt: now,
      updatedAt: now,
      version: 1,
      syncStatus: 'pending_insert',
      tags: recipe.tags,
      ingredients: mappedIngredients,
      steps: mappedSteps,
    };

    // Enqueue for cloud sync
    await this.enqueueSync(recipeId, 'INSERT', JSON.stringify(createdRecipeWithDetails));

    return createdRecipeWithDetails;
  }

  async update(
    recipe: Recipe,
    recipeIngredients: Ingredient[],
    recipeSteps: Step[],
  ): Promise<RecipeWithDetails> {
    const now = new Date().toISOString();
    const newVersion = (recipe.version || 1) + 1;

    await db.update(recipes).set({
      name: recipe.name,
      description: recipe.description,
      imageUri: recipe.imageUri,
      baseServings: recipe.baseServings,
      prepTime: recipe.prepTime,
      cookTime: recipe.cookTime,
      difficulty: recipe.difficulty,
      type: recipe.type,
      tags: JSON.stringify(recipe.tags),
      shareCode: recipe.shareCode ?? null,
      version: newVersion,
      syncStatus: 'pending_update',
      updatedAt: now,
    }).where(eq(recipes.id, recipe.id));

    await db.delete(ingredients).where(eq(ingredients.recipeId, recipe.id));
    await db.delete(steps).where(eq(steps.recipeId, recipe.id));

    const mappedIngredients: Ingredient[] = [];
    for (const ing of recipeIngredients) {
      await db.insert(ingredients).values({
        id: ing.id,
        recipeId: recipe.id,
        name: ing.name,
        quantity: ing.quantity,
        unit: ing.unit,
        optional: ing.optional ? 1 : 0,
        group: ing.group,
        scalable: ing.scalable ? 1 : 0,
      });
      mappedIngredients.push(ing);
    }

    const mappedSteps: Step[] = [];
    for (const step of recipeSteps) {
      await db.insert(steps).values({
        id: step.id,
        recipeId: recipe.id,
        order: step.order,
        description: step.description,
        durationMinutes: step.durationMinutes,
        isTimeDependent: step.isTimeDependent ? 1 : 0,
      });
      mappedSteps.push(step);
    }

    const updatedWithDetails: RecipeWithDetails = {
      ...recipe,
      version: newVersion,
      syncStatus: 'pending_update',
      updatedAt: now,
      ingredients: mappedIngredients,
      steps: mappedSteps,
    };

    // Enqueue update for cloud sync
    await this.enqueueSync(recipe.id, 'UPDATE', JSON.stringify(updatedWithDetails));

    return updatedWithDetails;
  }

  async delete(id: string): Promise<void> {
    const now = new Date().toISOString();
    // Soft-delete locally so it can be synced to cloud before permanent purge
    await db.update(recipes).set({
      deletedAt: now,
      syncStatus: 'pending_delete',
      updatedAt: now,
    }).where(eq(recipes.id, id));

    await this.enqueueSync(id, 'DELETE', JSON.stringify({ id }));
  }

  async updateShareCode(id: string, shareCode: string): Promise<void> {
    await db
      .update(recipes)
      .set({ shareCode })
      .where(eq(recipes.id, id));
  }

  async getByType(type: string): Promise<Recipe[]> {
    const rows = await db
      .select()
      .from(recipes)
      .where(and(eq(recipes.type, type), isNull(recipes.deletedAt)))
      .orderBy(recipes.updatedAt);
    return rows.map(mapRecipe);
  }

  async search(query: string): Promise<Recipe[]> {
    const rows = await db
      .select()
      .from(recipes)
      .where(and(like(recipes.name, `%${query}%`), isNull(recipes.deletedAt)))
      .orderBy(recipes.updatedAt);
    return rows.map(mapRecipe);
  }

  async assignUserIdToLocalRecipes(userId: string): Promise<void> {
    const rows = await db.select().from(recipes).where(isNull(recipes.userId));
    for (const row of rows) {
      await db.update(recipes).set({
        userId,
        syncStatus: 'pending_insert',
      }).where(eq(recipes.id, row.id));

      const details = await this.getById(row.id);
      if (details) {
        await this.enqueueSync(row.id, 'INSERT', JSON.stringify(details));
      }
    }
  }

  async upsertFromRemote(recipeWithDetails: RecipeWithDetails, lastSyncedAt: string): Promise<void> {
    const existing = await db.select().from(recipes).where(eq(recipes.id, recipeWithDetails.id)).limit(1);

    if (existing.length > 0) {
      // If deleted remotely
      if (recipeWithDetails.deletedAt) {
        await db.delete(recipes).where(eq(recipes.id, recipeWithDetails.id));
        await db.delete(ingredients).where(eq(ingredients.recipeId, recipeWithDetails.id));
        await db.delete(steps).where(eq(steps.recipeId, recipeWithDetails.id));
        return;
      }

      await db.update(recipes).set({
        userId: recipeWithDetails.userId,
        name: recipeWithDetails.name,
        description: recipeWithDetails.description,
        imageUri: recipeWithDetails.imageUri,
        baseServings: recipeWithDetails.baseServings,
        prepTime: recipeWithDetails.prepTime,
        cookTime: recipeWithDetails.cookTime,
        difficulty: recipeWithDetails.difficulty,
        type: recipeWithDetails.type,
        tags: JSON.stringify(recipeWithDetails.tags),
        shareCode: recipeWithDetails.shareCode ?? null,
        version: recipeWithDetails.version ?? 1,
        syncStatus: 'synced',
        deletedAt: null,
        lastSyncedAt,
        updatedAt: recipeWithDetails.updatedAt,
      }).where(eq(recipes.id, recipeWithDetails.id));

      await db.delete(ingredients).where(eq(ingredients.recipeId, recipeWithDetails.id));
      await db.delete(steps).where(eq(steps.recipeId, recipeWithDetails.id));
    } else {
      if (recipeWithDetails.deletedAt) return;

      await db.insert(recipes).values({
        id: recipeWithDetails.id,
        userId: recipeWithDetails.userId,
        name: recipeWithDetails.name,
        description: recipeWithDetails.description,
        imageUri: recipeWithDetails.imageUri,
        baseServings: recipeWithDetails.baseServings,
        prepTime: recipeWithDetails.prepTime,
        cookTime: recipeWithDetails.cookTime,
        difficulty: recipeWithDetails.difficulty,
        type: recipeWithDetails.type,
        tags: JSON.stringify(recipeWithDetails.tags),
        shareCode: recipeWithDetails.shareCode ?? null,
        version: recipeWithDetails.version ?? 1,
        syncStatus: 'synced',
        deletedAt: null,
        lastSyncedAt,
        createdAt: recipeWithDetails.createdAt,
        updatedAt: recipeWithDetails.updatedAt,
      });
    }

    for (const ing of recipeWithDetails.ingredients) {
      await db.insert(ingredients).values({
        id: ing.id,
        recipeId: recipeWithDetails.id,
        name: ing.name,
        quantity: ing.quantity,
        unit: ing.unit,
        optional: ing.optional ? 1 : 0,
        group: ing.group,
        scalable: ing.scalable ? 1 : 0,
      });
    }

    for (const step of recipeWithDetails.steps) {
      await db.insert(steps).values({
        id: step.id,
        recipeId: recipeWithDetails.id,
        order: step.order,
        description: step.description,
        durationMinutes: step.durationMinutes,
        isTimeDependent: step.isTimeDependent ? 1 : 0,
      });
    }
  }

  async getPendingSyncQueue(): Promise<SyncQueueItem[]> {
    const rows = await db.select().from(syncQueue).orderBy(syncQueue.createdAt);
    return rows.map((r) => ({
      id: r.id,
      recordId: r.recordId,
      operation: r.operation as SyncQueueItem['operation'],
      payload: r.payload,
      createdAt: r.createdAt,
      retryCount: r.retryCount,
    }));
  }

  async removeSyncQueueItem(id: string): Promise<void> {
    await db.delete(syncQueue).where(eq(syncQueue.id, id));
  }

  async enqueueSync(recordId: string, operation: 'INSERT' | 'UPDATE' | 'DELETE', payload: string): Promise<void> {
    const queueId = generateId();
    await db.insert(syncQueue).values({
      id: queueId,
      recordId,
      operation,
      payload,
      createdAt: new Date().toISOString(),
      retryCount: 0,
    });
  }
}
