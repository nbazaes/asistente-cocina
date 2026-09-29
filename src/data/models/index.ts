export type Difficulty = 'easy' | 'medium' | 'hard';
export type RecipeType = 'dish' | 'dessert' | 'drink' | 'bakery';
export type SyncStatus = 'synced' | 'pending_insert' | 'pending_update' | 'pending_delete';

export interface Recipe {
  id: string;
  userId?: string | null;
  name: string;
  description: string;
  imageUri: string | null;
  baseServings: number;
  prepTime: number;
  cookTime: number;
  difficulty: Difficulty;
  type: RecipeType;
  tags: string[];
  shareCode?: string | null;
  version?: number;
  syncStatus?: SyncStatus;
  deletedAt?: string | null;
  lastSyncedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SyncQueueItem {
  id: string;
  recordId: string;
  operation: 'INSERT' | 'UPDATE' | 'DELETE';
  payload: string;
  createdAt: string;
  retryCount: number;
}

export interface SharedRecipePayload {
  shareCode: string;
  recipe: Omit<Recipe, 'id' | 'userId' | 'syncStatus' | 'deletedAt' | 'lastSyncedAt'>;
  ingredients: Omit<Ingredient, 'id' | 'recipeId'>[];
  steps: Omit<Step, 'id' | 'recipeId'>[];
  sharedAt: string;
  authorName?: string;
}

export interface Ingredient {
  id: string;
  recipeId: string;
  name: string;
  quantity: number;
  unit: string;
  optional: boolean;
  group: string | null;
  scalable: boolean;
}

export interface Step {
  id: string;
  recipeId: string;
  order: number;
  description: string;
  durationMinutes: number | null;
  isTimeDependent: boolean;
}

export interface UserPantryItem {
  id: string;
  ingredientName: string;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatHistoryMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  imageDataUri: string | null;
  createdAt: string;
  position: number;
}

export interface RecipeWithDetails extends Recipe {
  ingredients: Ingredient[];
  steps: Step[];
}

export interface ScaledRecipe extends RecipeWithDetails {
  desiredServings: number;
  scaleFactor: number;
  scaledIngredients: ScaledIngredient[];
}

export interface ScaledIngredient extends Ingredient {
  scaledQuantity: number;
  displayQuantity: string;
}
