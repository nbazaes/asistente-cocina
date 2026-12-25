import { DEMO_RECIPES, formatQuantity, type DemoRecipe } from '../data/recipes';
import { ICONS } from './icons';

interface DemoState {
  recipeId: string;
  servings: number;
  view: 'ingredients' | 'steps';
  pantry: Record<string, boolean>;
  completedSteps: Record<string, boolean>;
}

function buildInitialPantry(recipe: DemoRecipe): Record<string, boolean> {
  const next: Record<string, boolean> = {};
  for (const ing of recipe.ingredients) {
    next[ing.id] = ing.inDefaultPantry;
  }
  return next;
}

export function initRecipeDemo(container: HTMLElement): void {
  const firstRecipe = DEMO_RECIPES[0];
  let state: DemoState = {
    recipeId: firstRecipe.id,
    servings: firstRecipe.baseServings,
    view: 'ingredients',
    pantry: buildInitialPantry(firstRecipe),
    completedSteps: {},
  };

  function getActiveRecipe(): DemoRecipe {
    return DEMO_RECIPES.find((r) => r.id === state.recipeId) ?? DEMO_RECIPES[0];
  }

  const tabsHtml = DEMO_RECIPES.map(
    (item) => `
      <button
        type="button"
        class="recipe-tab"
        aria-pressed="false"
        data-recipe-select="${item.id}"
      >
        ${item.shortLabel}
      </button>
    `,
  ).join('');

  container.innerHTML = `
    <div class="workbench-layout">
      <div class="workbench-figure-col" aria-live="polite">
        <span class="figure pantry-giant-figure" data-pantry-pct>100%</span>
        <p class="pantry-status-copy" data-pantry-status></p>
        <p class="pantry-subcopy num" data-pantry-count></p>
        <div class="pantry-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100" data-pantry-track>
          <div class="pantry-fill" data-pantry-fill style="transform: scaleX(1)"></div>
        </div>
        <button type="button" class="sheet-reset-btn" data-demo-reset>Restablecer ficha</button>
      </div>

      <div>
        <div class="recipe-tabs" role="group" aria-label="Recetas de ejemplo de SonIA">
          ${tabsHtml}
        </div>

        <div class="recipe-sheet-head">
          <div>
            <h3 class="recipe-sheet-title" data-demo-title></h3>
            <div class="recipe-sheet-meta num" data-demo-meta></div>
          </div>

          <div class="servings-control" aria-label="Escalar porciones">
            <button type="button" class="stepper-btn" data-servings-delta="-1" aria-label="Reducir comensales">
              ${ICONS.minus}
            </button>
            <span class="servings-readout num" data-servings-readout></span>
            <button type="button" class="stepper-btn" data-servings-delta="1" aria-label="Aumentar comensales">
              ${ICONS.plus}
            </button>
          </div>
        </div>

        <div class="sheet-subtabs">
          <div class="subtab-group" role="group" aria-label="Vista de la ficha">
            <button type="button" class="subtab-btn" data-view-select="ingredients" aria-pressed="true">
              Ingredientes
            </button>
            <button type="button" class="subtab-btn" data-view-select="steps" aria-pressed="false" data-steps-tab-label>
              Pasos
            </button>
          </div>
        </div>

        <div data-demo-list-host></div>
      </div>
    </div>
  `;

  const pctEl = container.querySelector<HTMLElement>('[data-pantry-pct]')!;
  const pantryStatusEl = container.querySelector<HTMLElement>('[data-pantry-status]')!;
  const pantryCountEl = container.querySelector<HTMLElement>('[data-pantry-count]')!;
  const pantryTrackEl = container.querySelector<HTMLElement>('[data-pantry-track]')!;
  const pantryFillEl = container.querySelector<HTMLElement>('[data-pantry-fill]')!;
  const titleEl = container.querySelector<HTMLElement>('[data-demo-title]')!;
  const metaEl = container.querySelector<HTMLElement>('[data-demo-meta]')!;
  const decBtn = container.querySelector<HTMLButtonElement>('[data-servings-delta="-1"]')!;
  const incBtn = container.querySelector<HTMLButtonElement>('[data-servings-delta="1"]')!;
  const readoutEl = container.querySelector<HTMLElement>('[data-servings-readout]')!;
  const ingViewBtn = container.querySelector<HTMLButtonElement>('[data-view-select="ingredients"]')!;
  const stepViewBtn = container.querySelector<HTMLButtonElement>('[data-view-select="steps"]')!;
  const resetBtn = container.querySelector<HTMLButtonElement>('[data-demo-reset]')!;
  const listHostEl = container.querySelector<HTMLElement>('[data-demo-list-host]')!;
  const recipeTabBtns = Array.from(container.querySelectorAll<HTMLButtonElement>('[data-recipe-select]'));

  function syncList(recipe: DemoRecipe, ratio: number): void {
    const active = document.activeElement as HTMLElement | null;
    const focusKey =
      active?.dataset.ingredientToggle
        ? `[data-ingredient-toggle="${active.dataset.ingredientToggle}"]`
        : active?.dataset.stepToggle
          ? `[data-step-toggle="${active.dataset.stepToggle}"]`
          : null;

    if (state.view === 'ingredients') {
      const ingredientsHtml = recipe.ingredients
        .map((ing) => {
          const checked = Boolean(state.pantry[ing.id]);
          const scaledQty = ing.scalable ? ing.quantity * ratio : ing.quantity;
          return `
            <li class="ingredient-item">
              <button
                type="button"
                class="ingredient-toggle"
                aria-pressed="${checked ? 'true' : 'false'}"
                data-ingredient-toggle="${ing.id}"
              >
                <span class="ingredient-left">
                  <span class="check-box">${checked ? ICONS.check : ''}</span>
                  <span class="ingredient-name">${ing.name}</span>
                </span>
                <span class="ingredient-qty num">${formatQuantity(scaledQty)}&nbsp;${ing.unit}</span>
              </button>
            </li>
          `;
        })
        .join('');
      listHostEl.innerHTML = `<ul class="ingredient-list">${ingredientsHtml}</ul>`;
    } else {
      const stepsHtml = recipe.steps
        .map((step) => {
          const stepKey = `${recipe.id}-${step.order}`;
          const done = Boolean(state.completedSteps[stepKey]);
          return `
            <li class="step-item">
              <button
                type="button"
                class="step-toggle"
                aria-pressed="${done ? 'true' : 'false'}"
                data-step-toggle="${stepKey}"
              >
                <span class="check-box">${done ? ICONS.check : ''}</span>
                <span class="step-text">${step.order}. ${step.description}</span>
                <span class="step-time num">${step.durationMinutes}&nbsp;min</span>
              </button>
            </li>
          `;
        })
        .join('');
      listHostEl.innerHTML = `<ol class="step-list">${stepsHtml}</ol>`;
    }

    if (focusKey) {
      listHostEl.querySelector<HTMLButtonElement>(focusKey)?.focus();
    }
  }

  function render(): void {
    const recipe = getActiveRecipe();
    const ratio = state.servings / recipe.baseServings;
    const totalIngredients = recipe.ingredients.length;
    const availableCount = recipe.ingredients.filter((ing) => Boolean(state.pantry[ing.id])).length;
    const matchPct = Math.round((availableCount / totalIngredients) * 100);
    const missingCount = totalIngredients - availableCount;
    const totalMinutes = recipe.prepTime + recipe.cookTime;

    for (const btn of recipeTabBtns) {
      btn.setAttribute('aria-pressed', btn.dataset.recipeSelect === recipe.id ? 'true' : 'false');
    }

    pctEl.textContent = `${matchPct}%`;
    pantryStatusEl.textContent =
      missingCount === 0
        ? 'Tienes todo en tu despensa para cocinar ahora.'
        : missingCount === 1
          ? 'Te falta un ingrediente para empezar.'
          : `Te faltan ${missingCount} ingredientes.`;
    pantryCountEl.textContent = `${availableCount} de ${totalIngredients} ingredientes marcados`;
    pantryTrackEl.setAttribute('aria-valuenow', String(matchPct));
    pantryFillEl.style.transform = `scaleX(${(matchPct / 100).toFixed(3)})`;

    titleEl.textContent = recipe.name;
    metaEl.innerHTML = `<span>${totalMinutes}&nbsp;min</span><span>${recipe.category}</span><span>${recipe.difficulty}</span>`;

    decBtn.disabled = state.servings <= 1;
    incBtn.disabled = state.servings >= 12;
    readoutEl.textContent = `${state.servings} ${state.servings === 1 ? 'persona' : 'personas'}`;

    ingViewBtn.setAttribute('aria-pressed', state.view === 'ingredients' ? 'true' : 'false');
    stepViewBtn.setAttribute('aria-pressed', state.view === 'steps' ? 'true' : 'false');
    stepViewBtn.textContent = `Pasos (${recipe.steps.length})`;

    const isDirty =
      state.servings !== recipe.baseServings ||
      recipe.ingredients.some((ing) => Boolean(state.pantry[ing.id]) !== ing.inDefaultPantry) ||
      recipe.steps.some((step) => Boolean(state.completedSteps[`${recipe.id}-${step.order}`]));
    resetBtn.disabled = !isDirty;

    syncList(recipe, ratio);
  }

  container.addEventListener('click', (event) => {
    const target = event.target as HTMLElement | null;
    if (!target) return;

    const recipeBtn = target.closest<HTMLButtonElement>('[data-recipe-select]');
    if (recipeBtn) {
      const found = DEMO_RECIPES.find((r) => r.id === recipeBtn.dataset.recipeSelect);
      if (found) {
        state = { ...state, recipeId: found.id, servings: found.baseServings, pantry: buildInitialPantry(found) };
        render();
      }
      return;
    }

    const deltaBtn = target.closest<HTMLButtonElement>('[data-servings-delta]');
    if (deltaBtn) {
      const delta = Number(deltaBtn.dataset.servingsDelta ?? '0');
      const nextServings = Math.max(1, Math.min(12, state.servings + delta));
      if (nextServings !== state.servings) {
        state = { ...state, servings: nextServings };
        render();
      }
      return;
    }

    const ingBtn = target.closest<HTMLButtonElement>('[data-ingredient-toggle]');
    if (ingBtn?.dataset.ingredientToggle) {
      const ingId = ingBtn.dataset.ingredientToggle;
      state = { ...state, pantry: { ...state.pantry, [ingId]: !state.pantry[ingId] } };
      render();
      return;
    }

    const stepBtn = target.closest<HTMLButtonElement>('[data-step-toggle]');
    if (stepBtn?.dataset.stepToggle) {
      const stepKey = stepBtn.dataset.stepToggle;
      state = { ...state, completedSteps: { ...state.completedSteps, [stepKey]: !state.completedSteps[stepKey] } };
      render();
      return;
    }

    const viewBtn = target.closest<HTMLButtonElement>('[data-view-select]');
    if (viewBtn?.dataset.viewSelect === 'ingredients' || viewBtn?.dataset.viewSelect === 'steps') {
      state = { ...state, view: viewBtn.dataset.viewSelect };
      render();
      return;
    }

    if (target.closest('[data-demo-reset]')) {
      const recipe = getActiveRecipe();
      state = { ...state, servings: recipe.baseServings, pantry: buildInitialPantry(recipe), completedSteps: {} };
      render();
    }
  });

  render();
}
