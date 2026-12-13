import { describe, expect, it } from "vitest";
import { scaleOf, scaleRecipe } from "./scale";
import type { Recipe } from "./types";

const recipe = {
  servings: 4,
  ingredients: [
    { id: "eggs", name: "eggs", quantity: 3, unit: null, token: { shape: "round", color: "#fff" } },
    { id: "salt", name: "salt", quantity: null, unit: null, token: { shape: "grain", color: "#fff" } },
  ],
} as unknown as Recipe;
const unknown = { ...recipe, servings: null };

describe("scaleRecipe", () => {
  it("multiplies every amount and the servings", () => {
    const scaled = scaleRecipe(recipe, 0.5);
    expect(scaled.servings).toBe(2);
    expect(scaled.ingredients.map((i) => i.quantity)).toEqual([1.5, null]);
  });

  it("keeps unknown servings unknown", () => {
    expect(scaleRecipe(unknown, 2).servings).toBeNull();
  });

  it("returns the recipe unchanged at 1×", () => {
    expect(scaleRecipe(recipe, 1)).toBe(recipe);
  });
});

describe("scaleOf", () => {
  it("scales a recipe with servings to the servings asked for", () => {
    expect(scaleOf(recipe, { serves: "6" })).toEqual({ factor: 1.5, serves: 6, query: "?serves=6" });
  });

  it("ignores servings that are not a whole number from 1 to 50", () => {
    for (const bad of [undefined, "", "0", "-2", "2.5", "abc", "51"]) expect(scaleOf(recipe, { serves: bad })).toEqual({ factor: 1, serves: 4, query: "" });
  });

  it("scales a recipe without servings by one of the offered multiples", () => {
    expect(scaleOf(unknown, { times: "2" })).toEqual({ factor: 2, serves: null, query: "?times=2" });
    expect(scaleOf(unknown, { times: "0.5" }).factor).toBe(0.5);
    expect(scaleOf(unknown, { times: "7", serves: "6" })).toEqual({ factor: 1, serves: null, query: "" });
  });
});
