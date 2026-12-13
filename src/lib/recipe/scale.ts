import type { Recipe } from "./types";

export const MAX_SERVINGS = 50;
/** For a recipe that never said how many it serves, the amounts can only be scaled by a multiple. */
export const MULTIPLES = [0.5, 1, 2, 3] as const;

type Param = string | string[] | undefined;
const one = (param: Param) => (Array.isArray(param) ? param[0] : param);

/**
 * How the viewer asked to scale this recipe: `?serves=` for one with a serving size, `?times=` for one without.
 * Anything missing or out of range means the recipe as written. `query` carries the choice to the next page.
 */
export function scaleOf(recipe: Recipe, params: { serves?: Param; times?: Param }): { factor: number; serves: number | null; query: string } {
  if (recipe.servings === null) {
    const times = MULTIPLES.find((m) => m === Number(one(params.times))) ?? 1;
    return { factor: times, serves: null, query: times === 1 ? "" : `?times=${times}` };
  }
  const n = Number(one(params.serves));
  const serves = Number.isInteger(n) && n >= 1 && n <= MAX_SERVINGS ? n : recipe.servings;
  return { factor: serves / recipe.servings, serves, query: serves === recipe.servings ? "" : `?serves=${serves}` };
}

/** The recipe with every ingredient amount multiplied by `factor`, and its servings with them. */
export function scaleRecipe<R extends Recipe>(recipe: R, factor: number): R {
  if (factor === 1) return recipe;
  return {
    ...recipe,
    servings: recipe.servings === null ? null : Math.round(recipe.servings * factor),
    ingredients: recipe.ingredients.map((i) => (i.quantity === null ? i : { ...i, quantity: i.quantity * factor })),
  };
}
