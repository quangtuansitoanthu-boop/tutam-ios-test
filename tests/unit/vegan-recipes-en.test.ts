import { describe, expect, it } from 'vitest';
import weekPack from '../../static/vegan/weeks/v5/2026-11-09.json';
import type { OfflineRecipe } from '../../src/lib/contracts/vegan-week';
import {
  buildVeganIngredientTranslationMap,
  loadEnglishVeganRecipes,
  localizeVeganRecipe,
} from '../../src/lib/i18n/vegan-recipes';

describe('English vegan recipe localization', () => {
  it('covers all 250 v5 recipes with matching ingredient and step counts', async () => {
    const map = await loadEnglishVeganRecipes();
    const recipes = weekPack.recipes as OfflineRecipe[];
    expect(recipes).toHaveLength(250);

    for (const recipe of recipes) {
      const entry = map[recipe.id];
      expect(entry, `Missing English translation for ${recipe.id}`).toBeDefined();
      const localized = localizeVeganRecipe(recipe, map);
      expect(localized.id).toBe(recipe.id);
      expect(localized.name).not.toBe(recipe.name);
      expect(localized.ingredients).toHaveLength(recipe.ingredients.length);
      expect(localized.steps).toHaveLength(recipe.steps.length);
      for (let i = 0; i < recipe.ingredients.length; i++) {
        expect(localized.ingredients[i].quantity).toBe(recipe.ingredients[i].quantity);
        expect(localized.ingredients[i].unit).toBe(recipe.ingredients[i].unit);
        expect(localized.ingredients[i].name.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('builds a canonical ingredient and note lookup map for shopping lists without breaking keys', async () => {
    const map = await loadEnglishVeganRecipes();
    const recipes = weekPack.recipes as OfflineRecipe[];
    const lookup = buildVeganIngredientTranslationMap(recipes, map);
    const sample = recipes[0];
    const firstIng = sample.ingredients[0];
    expect(lookup.names.get(firstIng.name.toLocaleLowerCase('vi').normalize('NFC'))).toBeTruthy();
    const noted = sample.ingredients.find((i) => i.note);
    if (noted?.note) {
      expect(lookup.notes.get(noted.note)).toBeTruthy();
    }
  });
});
