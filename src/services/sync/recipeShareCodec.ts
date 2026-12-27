import type { RecipeWithDetails, SharedRecipePayload } from '../../data/models';

export const SHARE_CODE_LENGTH = 6;
const SHARE_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SHORT_CODE_REGEX = /^[A-Z0-9]{6}$/;
const LEGACY_CODE_REGEX = /^COCINA-[A-Z0-9]{4}$/;
const RECIPE_TOKEN_REGEX = /RECIPE:([A-Za-z0-9+/=_%-]+)/;

/**
 * Generates a 6-character alphanumeric share code without ambiguous characters (e.g., 927F4A)
 */
export function generateShareCode(): string {
  let code = '';
  for (let i = 0; i < SHARE_CODE_LENGTH; i++) {
    code += SHARE_CODE_ALPHABET.charAt(Math.floor(Math.random() * SHARE_CODE_ALPHABET.length));
  }
  return code;
}

/**
 * Checks whether a string is a valid 6-character short share code.
 */
export function isValidShareCode(code?: string | null): code is string {
  if (!code) return false;
  return SHORT_CODE_REGEX.test(code.trim().toUpperCase());
}

function encodeBase64(input: string): string {
  if (typeof btoa === 'function') {
    return btoa(input);
  }
  return input;
}

function decodeBase64(input: string): string {
  if (typeof atob === 'function') {
    return atob(input);
  }
  return input;
}

/**
 * Encodes a recipe into a shareable string prefixed with RECIPE:
 */
export function encodeRecipePayload(
  recipe: RecipeWithDetails,
  shareCode: string,
  authorName?: string
): string {
  const payload: SharedRecipePayload = {
    shareCode,
    sharedAt: new Date().toISOString(),
    authorName: authorName || 'Chef Asistente',
    recipe: {
      name: recipe.name,
      description: recipe.description,
      imageUri: recipe.imageUri,
      baseServings: recipe.baseServings,
      prepTime: recipe.prepTime,
      cookTime: recipe.cookTime,
      difficulty: recipe.difficulty,
      type: recipe.type,
      tags: recipe.tags,
      createdAt: recipe.createdAt,
      updatedAt: recipe.updatedAt,
    },
    ingredients: recipe.ingredients.map((ing) => ({
      name: ing.name,
      quantity: ing.quantity,
      unit: ing.unit,
      optional: ing.optional,
      group: ing.group,
      scalable: ing.scalable,
    })),
    steps: recipe.steps.map((step) => ({
      order: step.order,
      description: step.description,
      durationMinutes: step.durationMinutes,
      isTimeDependent: step.isTimeDependent,
    })),
  };

  const json = JSON.stringify(payload);
  let encoded = '';
  try {
    encoded = encodeBase64(encodeURIComponent(json));
  } catch {
    encoded = encodeURIComponent(json);
  }

  return `RECIPE:${encoded}`;
}

/**
 * Extracts the raw payload token after RECIPE: from anywhere inside a pasted message.
 */
export function extractEncodedPayloadToken(rawInput: string): string | null {
  const match = rawInput.match(RECIPE_TOKEN_REGEX);
  return match ? match[1] : null;
}

function isValidPayloadObject(value: unknown): value is SharedRecipePayload {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<SharedRecipePayload>;
  return Boolean(
    candidate.recipe &&
      typeof candidate.recipe === 'object' &&
      typeof candidate.recipe.name === 'string' &&
      candidate.recipe.name.trim().length > 0 &&
      Array.isArray(candidate.ingredients) &&
      Array.isArray(candidate.steps)
  );
}

/**
 * Decodes a recipe from a raw RECIPE:... token, a full shared message containing RECIPE:...,
 * or a raw JSON payload.
 */
export function decodeRecipePayload(rawInput: string): SharedRecipePayload | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  try {
    const token = extractEncodedPayloadToken(trimmed);
    if (token) {
      let json = '';
      try {
        json = decodeURIComponent(decodeBase64(token));
      } catch {
        json = decodeURIComponent(token);
      }
      const parsed: unknown = JSON.parse(json);
      return isValidPayloadObject(parsed) ? parsed : null;
    }

    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      const parsed: unknown = JSON.parse(trimmed);
      return isValidPayloadObject(parsed) ? parsed : null;
    }
  } catch (e) {
    console.warn('Error parsing shared recipe payload:', e);
  }

  return null;
}

/**
 * Extracts a short 6-character share code (or legacy COCINA-XXXX code) from direct user input
 * or from a pasted share message.
 */
export function extractShareCode(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  const upper = trimmed.toUpperCase();
  if (SHORT_CODE_REGEX.test(upper) || LEGACY_CODE_REGEX.test(upper)) {
    return upper;
  }

  // Match labeled code inside a shared message, e.g. "Código de importación: 927F4A"
  const labeledMatch = trimmed.match(
    /c[oó]digo(?:\s+de\s+importaci[oó]n)?(?:\s*\([^)]*\))?\s*:\s*([A-Za-z0-9-]{6,11})/i
  );
  if (labeledMatch) {
    const candidate = labeledMatch[1].trim().toUpperCase();
    if (SHORT_CODE_REGEX.test(candidate) || LEGACY_CODE_REGEX.test(candidate)) {
      return candidate;
    }
  }

  // Fallback for legacy COCINA-XXXX anywhere in text
  const legacyMatch = trimmed.match(/\b(COCINA-[A-Za-z0-9]{4})\b/i);
  if (legacyMatch) {
    return legacyMatch[1].toUpperCase();
  }

  return null;
}

export interface BuildShareMessageParams {
  recipeName: string;
  shareCode: string;
  payloadString: string;
  cloudSynced: boolean;
}

/**
 * Builds the human-friendly message shared via WhatsApp or other messaging apps.
 */
export function buildShareMessage({
  recipeName,
  shareCode,
  payloadString,
  cloudSynced,
}: BuildShareMessageParams): string {
  if (cloudSynced) {
    return `🧑‍🍳 ¡Te comparto la receta de "${recipeName}" en SonIA!\n\nCódigo de importación: ${shareCode}\n\nTambién puedes pegar este mensaje completo en "Importar Receta":\n${payloadString}`;
  }

  return `🧑‍🍳 ¡Te comparto la receta de "${recipeName}" en SonIA!\n\nCopia y pega este mensaje completo en "Importar Receta" dentro de la app:\n${payloadString}`;
}
