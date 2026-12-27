import type { RecipeWithDetails, SharedRecipePayload } from '../../data/models';
import type { IRecipeRepository } from '../../data/repositories/interfaces/IRecipeRepository';
import { getSupabaseClient, isCloudConfigured } from '../cloud/cloudClient';
import {
  buildShareMessage,
  decodeRecipePayload,
  encodeRecipePayload,
  extractShareCode,
  generateShareCode,
  isValidShareCode,
} from './recipeShareCodec';

export interface ShareResult {
  shareCode: string;
  shareText: string;
  payloadString: string;
  cloudSynced: boolean;
}

export class CloudSyncService {
  /**
   * Generates a 6-character alphanumeric share code (e.g., 927F4A)
   */
  static generateShareCode(): string {
    return generateShareCode();
  }

  /**
   * Encodes a recipe into a shareable string representation
   */
  static encodeRecipePayload(recipe: RecipeWithDetails, shareCode: string, authorName?: string): string {
    return encodeRecipePayload(recipe, shareCode, authorName);
  }

  /**
   * Decodes a recipe from a share code, encoded string, or full shared message
   */
  static decodeRecipePayload(rawInput: string): SharedRecipePayload | null {
    return decodeRecipePayload(rawInput);
  }

  /**
   * Prepares a recipe to be shared directly 1-to-1
   */
  static async prepareShareRecipe(
    recipe: RecipeWithDetails,
    authorName?: string,
    clerkToken?: string | null
  ): Promise<ShareResult> {
    const shareCode = isValidShareCode(recipe.shareCode)
      ? recipe.shareCode.trim().toUpperCase()
      : this.generateShareCode();
    const payloadString = this.encodeRecipePayload(recipe, shareCode, authorName);

    let cloudSynced = false;

    // If Cloud is configured, attempt to save to cloud so the 6-char code works remotely
    if (isCloudConfigured()) {
      try {
        const client = getSupabaseClient(clerkToken);
        if (client) {
          const { error } = await client.from('shared_recipes').upsert(
            {
              share_code: shareCode,
              recipe_name: recipe.name,
              payload: payloadString,
              created_at: new Date().toISOString(),
            },
            { onConflict: 'share_code' }
          );

          if (error) {
            console.warn('Could not upload share code to cloud backend:', error);
          } else {
            cloudSynced = true;
          }
        }
      } catch (err) {
        console.warn('Could not upload share code to cloud backend:', err);
      }
    }

    const shareText = buildShareMessage({
      recipeName: recipe.name,
      shareCode,
      payloadString,
      cloudSynced,
    });

    return {
      shareCode,
      shareText,
      payloadString,
      cloudSynced,
    };
  }

  /**
   * Imports a shared recipe by its 6-character code, encoded string, or full shared message into local SQLite
   */
  static async importRecipe(
    codeOrData: string,
    repo: IRecipeRepository,
    currentUserId?: string | null,
    clerkToken?: string | null
  ): Promise<RecipeWithDetails> {
    const trimmed = codeOrData.trim();
    let payload = this.decodeRecipePayload(trimmed);

    // If payload is not embedded in the pasted text, try fetching from Cloud by short code
    if (!payload) {
      const shortCode = extractShareCode(trimmed);
      if (shortCode) {
        if (!isCloudConfigured()) {
          throw new Error(
            'Los códigos cortos de 6 caracteres requieren sincronización en la nube. Pide que te envíen el mensaje completo para importarlo.'
          );
        }

        const client = getSupabaseClient(clerkToken);
        if (!client) {
          throw new Error('No se pudo conectar con la nube para buscar ese código.');
        }

        const { data, error } = await client
          .from('shared_recipes')
          .select('payload')
          .eq('share_code', shortCode)
          .maybeSingle();

        if (error) {
          console.warn('Error fetching shared recipe by code:', error);
          throw new Error(
            `No se pudo consultar el código "${shortCode}". Revisa tu conexión o pega el mensaje completo.`
          );
        }

        if (data?.payload) {
          payload = this.decodeRecipePayload(data.payload);
        } else {
          throw new Error(
            `No se encontró ninguna receta con el código "${shortCode}". Verifica que esté bien escrito o pega el mensaje completo.`
          );
        }
      }
    }

    if (!payload || !payload.recipe) {
      throw new Error(
        'No se pudo reconocer la receta. Introduce un código de 6 caracteres válido o pega el mensaje completo compartido.'
      );
    }

    // Save as a new local recipe
    const imported = await repo.create(
      {
        ...payload.recipe,
        userId: currentUserId ?? null,
        shareCode: isValidShareCode(payload.shareCode) ? payload.shareCode.trim().toUpperCase() : null,
      },
      payload.ingredients,
      payload.steps
    );

    return imported;
  }

  /**
   * Synchronizes local pending operations to Cloud when online
   */
  static async syncWithCloud(
    repo: IRecipeRepository,
    userId: string,
    clerkToken?: string | null
  ): Promise<{ syncedCount: number; errors: number }> {
    if (!isCloudConfigured() || !userId) {
      return { syncedCount: 0, errors: 0 };
    }

    const client = getSupabaseClient(clerkToken);
    if (!client) {
      return { syncedCount: 0, errors: 0 };
    }

    let syncedCount = 0;
    let errors = 0;

    try {
      const queue = await repo.getPendingSyncQueue();

      for (const item of queue) {
        try {
          if (item.operation === 'INSERT' || item.operation === 'UPDATE') {
            const recipeData = JSON.parse(item.payload) as RecipeWithDetails;
            
            // Upsert recipe in Supabase
            const { error: recipeError } = await client.from('recipes').upsert({
              id: recipeData.id,
              owner_id: userId,
              name: recipeData.name,
              description: recipeData.description,
              image_url: recipeData.imageUri,
              base_servings: recipeData.baseServings,
              prep_time: recipeData.prepTime,
              cook_time: recipeData.cookTime,
              difficulty: recipeData.difficulty,
              type: recipeData.type,
              tags: recipeData.tags,
              share_code: recipeData.shareCode,
              version: recipeData.version || 1,
              updated_at: recipeData.updatedAt,
            });

            if (recipeError) throw recipeError;

            // Upsert ingredients & steps
            await client.from('ingredients').delete().eq('recipe_id', recipeData.id);
            if (recipeData.ingredients?.length > 0) {
              await client.from('ingredients').insert(
                recipeData.ingredients.map((ing) => ({
                  recipe_id: recipeData.id,
                  name: ing.name,
                  quantity: ing.quantity,
                  unit: ing.unit,
                  optional: ing.optional,
                  group: ing.group,
                  scalable: ing.scalable,
                }))
              );
            }

            await client.from('steps').delete().eq('recipe_id', recipeData.id);
            if (recipeData.steps?.length > 0) {
              await client.from('steps').insert(
                recipeData.steps.map((step) => ({
                  recipe_id: recipeData.id,
                  order: step.order,
                  description: step.description,
                  duration_minutes: step.durationMinutes,
                  is_time_dependent: step.isTimeDependent,
                }))
              );
            }
          } else if (item.operation === 'DELETE') {
            const { id } = JSON.parse(item.payload);
            await client.from('recipes').delete().eq('id', id);
          }

          await repo.removeSyncQueueItem(item.id);
          syncedCount++;
        } catch (itemErr) {
          console.warn('Error syncing queue item:', itemErr);
          errors++;
        }
      }

      // Pull updates from cloud
      const { data: remoteRecipes, error: pullError } = await client
        .from('recipes')
        .select(`
          *,
          ingredients (*),
          steps (*)
        `)
        .eq('owner_id', userId);

      if (!pullError && remoteRecipes) {
        const now = new Date().toISOString();
        for (const remote of remoteRecipes) {
          const formatted: RecipeWithDetails = {
            id: remote.id,
            userId: remote.owner_id,
            name: remote.name,
            description: remote.description || '',
            imageUri: remote.image_url,
            baseServings: remote.base_servings || 2,
            prepTime: remote.prep_time || 0,
            cookTime: remote.cook_time || 0,
            difficulty: remote.difficulty,
            type: remote.type,
            tags: remote.tags || [],
            shareCode: remote.share_code,
            version: remote.version || 1,
            syncStatus: 'synced',
            deletedAt: remote.deleted_at,
            lastSyncedAt: now,
            createdAt: remote.created_at,
            updatedAt: remote.updated_at,
            ingredients: (remote.ingredients || []).map((ing: any) => ({
              id: ing.id,
              recipeId: remote.id,
              name: ing.name,
              quantity: Number(ing.quantity) || 0,
              unit: ing.unit || '',
              optional: Boolean(ing.optional),
              group: ing.group || null,
              scalable: ing.scalable !== false,
            })),
            steps: (remote.steps || []).map((st: any) => ({
              id: st.id,
              recipeId: remote.id,
              order: st.order || 0,
              description: st.description || '',
              durationMinutes: st.duration_minutes || null,
              isTimeDependent: Boolean(st.is_time_dependent),
            })),
          };

          await repo.upsertFromRemote(formatted, now);
        }
      }
    } catch (err) {
      console.warn('Cloud sync error:', err);
      errors++;
    }

    return { syncedCount, errors };
  }

  /**
   * Associates all local recipes created while logged out to the new Clerk user ID
   */
  static async migrateGuestRecipesToUser(userId: string, repo: IRecipeRepository): Promise<void> {
    if (!userId) return;
    try {
      await repo.assignUserIdToLocalRecipes(userId);
    } catch (e) {
      console.warn('Error assigning user ID to guest recipes:', e);
    }
  }
}
