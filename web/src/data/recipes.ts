export interface DemoIngredient {
  readonly id: string;
  readonly name: string;
  readonly quantity: number;
  readonly unit: string;
  readonly scalable: boolean;
  readonly optional?: boolean;
  readonly inDefaultPantry: boolean;
}

export interface DemoStep {
  readonly order: number;
  readonly description: string;
  readonly durationMinutes: number;
}

export interface DemoRecipe {
  readonly id: string;
  readonly shortLabel: string;
  readonly name: string;
  readonly category: string;
  readonly difficulty: string;
  readonly baseServings: number;
  readonly prepTime: number;
  readonly cookTime: number;
  readonly ingredients: readonly DemoIngredient[];
  readonly steps: readonly DemoStep[];
}

export const DEMO_RECIPES: readonly DemoRecipe[] = [
  {
    id: 'tortilla',
    shortLabel: 'Tortilla de patatas',
    name: 'Tortilla de patatas',
    category: 'Plato principal',
    difficulty: 'Fácil',
    baseServings: 4,
    prepTime: 15,
    cookTime: 30,
    ingredients: [
      { id: 'patatas', name: 'patatas', quantity: 500, unit: 'g', scalable: true, inDefaultPantry: true },
      { id: 'cebolla', name: 'cebolla', quantity: 1, unit: 'unidad', scalable: true, inDefaultPantry: true },
      { id: 'huevos', name: 'huevos', quantity: 5, unit: 'unidades', scalable: true, inDefaultPantry: true },
      { id: 'aceite', name: 'aceite de oliva', quantity: 200, unit: 'ml', scalable: true, inDefaultPantry: true },
      { id: 'sal', name: 'sal', quantity: 1, unit: 'cdta', scalable: false, inDefaultPantry: true },
    ],
    steps: [
      { order: 1, description: 'Pela las patatas y córtalas en láminas finas. Pica la cebolla en juliana.', durationMinutes: 10 },
      { order: 2, description: 'Pocha las patatas con la cebolla en aceite a fuego medio-bajo hasta que queden tiernas.', durationMinutes: 20 },
      { order: 3, description: 'Escurre bien, bate los huevos con la sal y mezcla con las patatas templadas.', durationMinutes: 2 },
      { order: 4, description: 'Cuaja en sartén antiadherente 3 a 4 minutos por cada lado y deja reposar 2 minutos.', durationMinutes: 10 },
    ],
  },
  {
    id: 'pollo-curry',
    shortLabel: 'Pollo al curry',
    name: 'Pollo al curry con coco',
    category: 'Plato principal',
    difficulty: 'Media',
    baseServings: 4,
    prepTime: 15,
    cookTime: 30,
    ingredients: [
      { id: 'pollo', name: 'pechuga de pollo', quantity: 500, unit: 'g', scalable: true, inDefaultPantry: true },
      { id: 'coco', name: 'leche de coco', quantity: 400, unit: 'ml', scalable: true, inDefaultPantry: false },
      { id: 'cebolla-c', name: 'cebolla', quantity: 1, unit: 'unidad', scalable: true, inDefaultPantry: true },
      { id: 'ajo-c', name: 'ajo', quantity: 2, unit: 'dientes', scalable: false, inDefaultPantry: true },
      { id: 'curry', name: 'curry en polvo', quantity: 2, unit: 'cdas', scalable: true, inDefaultPantry: true },
      { id: 'arroz', name: 'arroz basmati', quantity: 300, unit: 'g', scalable: true, inDefaultPantry: false },
    ],
    steps: [
      { order: 1, description: 'Corta el pollo en cubos y pica la cebolla, el ajo y el jengibre.', durationMinutes: 10 },
      { order: 2, description: 'Sofríe la cebolla hasta que esté transparente y añade ajo y jengibre 1 minuto.', durationMinutes: 5 },
      { order: 3, description: 'Dora el pollo por todos lados e incorpora el curry en polvo.', durationMinutes: 5 },
      { order: 4, description: 'Vierte la leche de coco, reduce a fuego lento 15 a 20 min y sirve sobre arroz basmati.', durationMinutes: 20 },
    ],
  },
  {
    id: 'tarta-manzana',
    shortLabel: 'Tarta de manzana',
    name: 'Tarta de manzana casera',
    category: 'Postre',
    difficulty: 'Media',
    baseServings: 6,
    prepTime: 30,
    cookTime: 45,
    ingredients: [
      { id: 'harina', name: 'harina de trigo', quantity: 250, unit: 'g', scalable: true, inDefaultPantry: true },
      { id: 'mantequilla', name: 'mantequilla fría', quantity: 125, unit: 'g', scalable: true, inDefaultPantry: true },
      { id: 'azucar', name: 'azúcar', quantity: 100, unit: 'g', scalable: true, inDefaultPantry: true },
      { id: 'huevo-t', name: 'huevo', quantity: 1, unit: 'unidad', scalable: false, inDefaultPantry: true },
      { id: 'manzanas', name: 'manzanas', quantity: 4, unit: 'unidades', scalable: true, inDefaultPantry: false },
      { id: 'canela', name: 'canela en polvo', quantity: 1, unit: 'cdta', scalable: false, inDefaultPantry: true },
    ],
    steps: [
      { order: 1, description: 'Mezcla harina y mantequilla fría hasta lograr textura arenosa; integra azúcar y huevo y refrigera 30 min.', durationMinutes: 30 },
      { order: 2, description: 'Pela y lamina las manzanas; mézclalas con canela, azúcar moreno y zumo de limón.', durationMinutes: 10 },
      { order: 3, description: 'Estira la masa sobre un molde engrasado, pincha la base y dispone las manzanas.', durationMinutes: 10 },
      { order: 4, description: 'Hornea a 180 °C durante 40 a 45 minutos hasta que esté dorada.', durationMinutes: 45 },
    ],
  },
  {
    id: 'gazpacho',
    shortLabel: 'Gazpacho andaluz',
    name: 'Gazpacho andaluz',
    category: 'Plato frío',
    difficulty: 'Fácil',
    baseServings: 4,
    prepTime: 15,
    cookTime: 0,
    ingredients: [
      { id: 'tomates', name: 'tomates maduros', quantity: 1, unit: 'kg', scalable: true, inDefaultPantry: true },
      { id: 'pepino', name: 'pepino', quantity: 1, unit: 'unidad', scalable: false, inDefaultPantry: false },
      { id: 'pimiento', name: 'pimiento verde', quantity: 1, unit: 'unidad', scalable: false, inDefaultPantry: true },
      { id: 'pan', name: 'pan del día anterior', quantity: 50, unit: 'g', scalable: true, inDefaultPantry: true },
      { id: 'aove', name: 'aceite de oliva virgen extra', quantity: 50, unit: 'ml', scalable: true, inDefaultPantry: true },
      { id: 'vinagre', name: 'vinagre de Jerez', quantity: 2, unit: 'cdas', scalable: false, inDefaultPantry: true },
    ],
    steps: [
      { order: 1, description: 'Lava y trocea los tomates maduros, el pepino y el pimiento verde.', durationMinutes: 5 },
      { order: 2, description: 'Tritura todo con el ajo, el pan, el aceite y el vinagre hasta obtener una crema fina.', durationMinutes: 3 },
      { order: 3, description: 'Ajusta textura con agua fría, corrige sal y refrigera al menos 2 horas.', durationMinutes: 120 },
    ],
  },
];

export function formatQuantity(value: number): string {
  if (Number.isInteger(value)) {
    return String(value);
  }
  const rounded = Math.round(value * 10) / 10;
  return rounded.toString().replace('.', ',');
}
