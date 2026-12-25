import { describe, expect, it } from "vitest";
import type { Recipe } from "@/lib/recipe/types";
import { acceptTitle, applyAnnotations } from "./annotate";

const text = "Heat oil, then fry the garlic and chilies for 30 seconds. Keep frying while slicing the tomatoes.";

describe("acceptTitle", () => {
  it("trims and drops the final period", () => {
    expect(acceptTitle("  Fry garlic and chilies. ", text)).toBe("Fry garlic and chilies");
  });

  it("matches words by stem", () => {
    expect(acceptTitle("Slice tomato", text)).toBe("Slice tomato");
    expect(acceptTitle("Frying the chili", "Fry the chilies.")).toBe("Frying the chili");
    expect(acceptTitle("Chop onions", "Keep chopping the onion.")).toBe("Chop onions");
  });

  it("rejects an empty title, a long one and a word that is not in the recipe", () => {
    expect(acceptTitle(" . ", text)).toBeUndefined();
    expect(acceptTitle("Fry the garlic and the chilies and the tomatoes", text)).toBeUndefined();
    expect(acceptTitle("Fry the shallots", text)).toBeUndefined();
  });
});

const recipe: Recipe = {
  id: "r",
  title: "Garlic greens",
  description: "",
  cuisine: "Other",
  difficulty: "easy",
  servings: 2,
  prepMinutes: 5,
  cookMinutes: 5,
  ingredients: [{ id: "garlic", name: "garlic", quantity: 2, unit: "clove", token: { shape: "bulb", color: "#eeeeee" } }],
  steps: [
    { text: "Fry the garlic for 30 seconds.", technique: "fry", heat: "high", cue: "Fragrant", timers: [{ seconds: 30, mode: "stay", label: "Fry" }], uses: [{ ingredientId: "garlic" }], scene: { vessel: "pan", contents: ["garlic"] } },
    { text: "Toss and serve.", technique: "plate", timers: [{ seconds: 60, mode: "stay", label: "Rest" }], uses: [] },
  ],
};

describe("applyAnnotations", () => {
  const two = [
    { seconds: 30, mode: "stay" as const, label: "Fry the garlic" },
    { seconds: 120, mode: "stay" as const, label: "Cook the greens" },
  ];

  it("sets titles and timers and leaves everything else identical", () => {
    const before = structuredClone(recipe);
    const out = applyAnnotations(recipe, { steps: [{ title: "Fry the garlic", timers: two }, { title: "Toss greens", timers: [] }] });
    expect(out).toEqual({ ...before, steps: [{ ...before.steps[0], title: "Fry the garlic", timers: two }, { ...before.steps[1], title: "Toss greens" }] });
    expect(recipe).toEqual(before);
  });

  it("leaves a step untitled when the title uses a word that is not in the recipe", () => {
    const out = applyAnnotations(recipe, { steps: [{ title: "Char the shallots", timers: [] }, { title: "Serve", timers: [] }] });
    expect(out.steps[0]).toEqual(recipe.steps[0]);
    expect(out.steps[1].title).toBe("Serve");
  });

  it("throws when the step counts differ", () => {
    expect(() => applyAnnotations(recipe, { steps: [{ title: "Fry", timers: [] }] })).toThrow("2 steps");
  });
});
