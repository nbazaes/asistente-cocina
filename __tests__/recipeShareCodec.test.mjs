import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

const {
  SHARE_CODE_LENGTH,
  generateShareCode,
  isValidShareCode,
  encodeRecipePayload,
  decodeRecipePayload,
  extractShareCode,
  buildShareMessage,
} = await import('../src/services/sync/recipeShareCodec.ts');

const sampleRecipe = {
  id: 'rec-1',
  name: 'Tortilla de patatas',
  description: 'La auténtica tortilla española, con patatas y cebolla pochada.',
  imageUri: null,
  baseServings: 4,
  prepTime: 15,
  cookTime: 30,
  difficulty: 'easy',
  type: 'dish',
  tags: ['española', 'tradicional', 'sartén'],
  createdAt: '2026-12-25T21:11:37.272Z',
  updatedAt: '2026-12-25T21:11:37.272Z',
  ingredients: [
    {
      id: 'ing-1',
      recipeId: 'rec-1',
      name: 'patatas',
      quantity: 500,
      unit: 'g',
      optional: false,
      group: null,
      scalable: true,
    },
    {
      id: 'ing-2',
      recipeId: 'rec-1',
      name: 'huevos',
      quantity: 5,
      unit: 'unidades',
      optional: false,
      group: null,
      scalable: true,
    },
  ],
  steps: [
    {
      id: 'step-1',
      recipeId: 'rec-1',
      order: 0,
      description: 'Pela las patatas y córtalas en láminas finas.',
      durationMinutes: 10,
      isTimeDependent: true,
    },
  ],
};

describe('recipeShareCodec', () => {
  it('generates 6-character alphanumeric codes without ambiguous characters', () => {
    for (let i = 0; i < 30; i++) {
      const code = generateShareCode();
      assert.equal(code.length, SHARE_CODE_LENGTH);
      assert.equal(isValidShareCode(code), true);
      assert.doesNotMatch(code, /[01OI]/);
    }
    assert.equal(isValidShareCode('COCINA-927F'), false);
    assert.equal(isValidShareCode('927F4A'), true);
    assert.equal(isValidShareCode('927f4a'), true);
    assert.equal(isValidShareCode('12345'), false);
  });

  it('encodes and decodes a recipe from a raw RECIPE: token or a full WhatsApp message', () => {
    const code = '927F4A';
    const token = encodeRecipePayload(sampleRecipe, code, 'Nicolás Bazaes');
    assert.ok(token.startsWith('RECIPE:'));

    const decodedDirect = decodeRecipePayload(token);
    assert.ok(decodedDirect);
    assert.equal(decodedDirect.shareCode, code);
    assert.equal(decodedDirect.recipe.name, 'Tortilla de patatas');
    assert.equal(decodedDirect.ingredients.length, 2);
    assert.equal(decodedDirect.steps.length, 1);

    const fullMessage = buildShareMessage({
      recipeName: sampleRecipe.name,
      shareCode: code,
      payloadString: token,
      cloudSynced: true,
    });
    assert.ok(fullMessage.includes(`Código de importación: ${code}`));

    // Simulate user pasting the entire message with trailing punctuation
    const decodedFromFullMessage = decodeRecipePayload(`${fullMessage}.`);
    assert.ok(decodedFromFullMessage);
    assert.equal(decodedFromFullMessage.shareCode, code);
    assert.equal(decodedFromFullMessage.recipe.name, 'Tortilla de patatas');
    assert.equal(decodedFromFullMessage.recipe.description, sampleRecipe.description);
  });

  it('decodes legacy shared messages with COCINA-XXXX and trailing period after RECIPE token', () => {
    const token = encodeRecipePayload(sampleRecipe, 'COCINA-927F', 'Nicolás Bazaes');
    const legacyMessage = `🧑‍🍳 ¡Te comparto la receta de "Tortilla de patatas" en Asistente de Cocina!\n\nCódigo de importación: COCINA-927F\n\nO importa directamente pegando este código en tu app: ${token}.`;

    const decoded = decodeRecipePayload(legacyMessage);
    assert.ok(decoded);
    assert.equal(decoded.shareCode, 'COCINA-927F');
    assert.equal(decoded.recipe.name, 'Tortilla de patatas');
  });

  it('extracts 6-char codes and legacy COCINA-XXXX codes from direct input or pasted messages', () => {
    assert.equal(extractShareCode('927f4a'), '927F4A');
    assert.equal(extractShareCode('  K8M3P2  '), 'K8M3P2');
    assert.equal(extractShareCode('cocina-927f'), 'COCINA-927F');
    assert.equal(
      extractShareCode('🧑‍🍳 ¡Te comparto!\n\nCódigo de importación: 927F4A\n\nDisfrútala'),
      '927F4A'
    );
    assert.equal(
      extractShareCode('Código de importación: COCINA-927F'),
      'COCINA-927F'
    );
    assert.equal(extractShareCode('Hola, esta receta es muy rica'), null);
  });

  it('omits short code from share message when cloudSynced is false', () => {
    const token = encodeRecipePayload(sampleRecipe, '927F4A', 'Chef');
    const offlineMessage = buildShareMessage({
      recipeName: sampleRecipe.name,
      shareCode: '927F4A',
      payloadString: token,
      cloudSynced: false,
    });
    assert.equal(offlineMessage.includes('Código de importación:'), false);
    assert.ok(offlineMessage.includes(token));
    assert.ok(decodeRecipePayload(offlineMessage));
  });

  it('rejects invalid or incomplete payloads cleanly', () => {
    assert.equal(decodeRecipePayload(''), null);
    assert.equal(decodeRecipePayload('927F4A'), null);
    assert.equal(decodeRecipePayload('RECIPE:not-valid-base64!!!'), null);
    assert.equal(decodeRecipePayload('{"foo":"bar"}'), null);
  });
});
