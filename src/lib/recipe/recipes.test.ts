import { describe, expect, it } from "vitest";
import { acceptTitle } from "@/lib/import/annotate";
import { SEED_RECIPES } from "./seed-recipes";
import { TECHNIQUES } from "./types";

describe("seed recipes", () => {
  it("have unique ids", () => {
    const ids = SEED_RECIPES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(SEED_RECIPES.map((r) => [r.title, r] as const))("%s is internally consistent", (_, recipe) => {
    const ids = recipe.ingredients.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(recipe.steps.length).toBeGreaterThan(0);

    const used = new Set<string>();
    for (const step of recipe.steps) {
      expect(TECHNIQUES).toContain(step.technique);
      expect(step.text.length).toBeGreaterThan(0);
      for (const timer of step.timers) expect(timer.seconds).toBeGreaterThan(0);
      for (const use of step.uses) {
        expect(ids, `${step.text} uses ${use.ingredientId}`).toContain(use.ingredientId);
        used.add(use.ingredientId);
      }
    }
    expect([...used].sort(), "every ingredient is used by some step").toEqual([...ids].sort());
  });

  it.each(SEED_RECIPES.map((r) => [r.title, r] as const))("%s has a short title on every step, in the recipe's words", (_, recipe) => {
    const recipeText = [recipe.title, ...recipe.ingredients.map((i) => i.name), ...recipe.steps.map((s) => s.text)].join(" ");
    for (const { title = "", text } of recipe.steps) {
      const words = title.split(" ").length;
      expect(words, `"${title}" for: ${text}`).toBeGreaterThanOrEqual(2);
      expect(words, title).toBeLessThanOrEqual(5);
      expect(title.length, title).toBeLessThanOrEqual(40);
      expect(title).not.toMatch(/\.$/);
      expect(acceptTitle(title, recipeText), title).toBe(title);
    }
  });
});
