import type { OfflineRecipe } from '$lib/contracts/vegan-week';

export interface VeganRecipeTranslation {
  name: string;
  ingredients: Array<{ name: string; note?: string }>;
  steps: string[];
}

export type VeganRecipeTranslationMap = Record<string, VeganRecipeTranslation>;

export interface VeganIngredientTranslationLookup {
  names: Map<string, string>;
  notes: Map<string, string>;
}

let cachedEnglishRecipes: Promise<VeganRecipeTranslationMap> | null = null;

/** Lazy-load English translations for the bundled vegan recipes only when EN locale is active. */
export function loadEnglishVeganRecipes(): Promise<VeganRecipeTranslationMap> {
  cachedEnglishRecipes ??= import('$lib/data/vegan-recipes-en.json').then(
    (mod) => mod.default as VeganRecipeTranslationMap,
  );
  return cachedEnglishRecipes;
}

export function localizeVeganRecipe(
  recipe: OfflineRecipe,
  translations: VeganRecipeTranslationMap | null,
): OfflineRecipe {
  const translated = translations?.[recipe.id];
  if (!translated) return recipe;
  return {
    ...recipe,
    name: translated.name || recipe.name,
    ingredients: recipe.ingredients.map((item, index) => {
      const next = translated.ingredients[index];
      if (!next) return item;
      return {
        ...item,
        name: next.name || item.name,
        ...(next.note !== undefined ? { note: next.note } : item.note !== undefined ? { note: item.note } : {}),
      };
    }),
    steps: translated.steps.length === recipe.steps.length ? translated.steps : recipe.steps,
  };
}

export function buildVeganIngredientTranslationMap(
  recipes: readonly OfflineRecipe[],
  translations: VeganRecipeTranslationMap | null,
): VeganIngredientTranslationLookup {
  const names = new Map<string, string>();
  const notes = new Map<string, string>();
  if (!translations) return { names, notes };
  for (const recipe of recipes) {
    const translated = translations[recipe.id];
    if (!translated) continue;
    recipe.ingredients.forEach((item, index) => {
      const next = translated.ingredients[index];
      if (!next) return;
      const key = item.name.toLocaleLowerCase('vi').normalize('NFC');
      if (next.name && !names.has(key)) names.set(key, next.name);
      if (item.note && next.note && !notes.has(item.note)) notes.set(item.note, next.note);
    });
  }
  return { names, notes };
}
