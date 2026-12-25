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

  it.each([
    ["shred", "shredded"], ["shredded", "shred"], ["use", "using"], ["using", "use"], ["ice", "iced"], ["iced", "ice"],
    ["leaf", "leaves"], ["leaves", "leaf"], ["half", "halves"], ["halves", "half"], ["knife", "knives"],
    ["chop", "chopping"], ["bake", "baking"], ["mix", "mixed"], ["add", "added"], ["slice", "slices"], ["peach", "peaches"],
    ["saute", "sauteed"], ["sauté", "sautéed"], ["saute", "sautéed"], ["sauté", "sauteed"], ["puree", "pureed"], ["purée", "puréed"],
  ])("matches %s to %s", (title, word) => {
    expect(acceptTitle(title, word)).toBe(title);
  });

  it.each([
    ["shred", "red"], ["us", "using"], ["ice", "rice"], ["leaf", "lean"], ["half", "hall"], ["see", "seed"], ["se", "seed"], ["fee", "feed"], ["fe", "feed"],
    ["tap", "taped"], ["plan", "planes"], ["hop", "hoping"], ["br", "bring"],
  ])("does not match %s to %s", (title, word) => {
    expect(acceptTitle(title, word)).toBeUndefined();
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
  const fry = { seconds: 30, mode: "stay" as const, label: "Fry the garlic" };
  const greens = { seconds: 120, mode: "stay" as const, label: "Cook the greens" };
  const hand = [
    { seconds: 30, mode: "background" as const, label: "My garlic" },
    { seconds: 600, mode: "background" as const, label: "My sauce" },
  ];
  const withTimers = (timers: Recipe["steps"][number]["timers"]): Recipe => ({ ...recipe, steps: [{ ...recipe.steps[0], timers }] });
  const answer = (timers: Recipe["steps"][number]["timers"]) => ({ steps: [{ title: "Fry the garlic", timers }] });

  it("sets titles and added timers and leaves everything else identical", () => {
    const before = structuredClone(recipe);
    const out = applyAnnotations(recipe, { steps: [{ title: "Fry the garlic", timers: [fry, greens] }, { title: "Toss greens", timers: [] }] });
    expect(out).toEqual({
      ...before,
      steps: [{ ...before.steps[0], title: "Fry the garlic", timers: [before.steps[0].timers[0], greens] }, { ...before.steps[1], title: "Toss greens" }],
    });
    expect(recipe).toEqual(before);
  });

  it.each([
    ["has fewer timers", [fry]],
    ["has a different duration", [fry, greens, { ...greens, seconds: 500 }]],
    ["has the same set", [{ ...greens, seconds: 600 }, fry]],
    ["has one of two equal durations", [fry, greens, { ...greens, seconds: 600 }]],
  ])("keeps the timers, and still sets the title, when the answer %s", (name, timers) => {
    const saved = name === "has one of two equal durations" ? [hand[0], hand[0]] : hand;
    const out = applyAnnotations(withTimers(saved), answer(timers));
    expect(out.steps[0].timers).toBe(saved);
    expect(out.steps[0].title).toBe("Fry the garlic");
  });

  it("adds a new wait in the answer's order, keeping the saved label and mode of the others", () => {
    const out = applyAnnotations(withTimers(hand), answer([{ ...greens, seconds: 600 }, greens, fry]));
    expect(out.steps[0].timers).toEqual([hand[1], greens, hand[0]]);
  });

  it("gives a step with no timer the answer's timers", () => {
    expect(applyAnnotations(withTimers([]), answer([fry, greens])).steps[0].timers).toEqual([fry, greens]);
  });

  it("never drops a saved timer over 24 hours, whatever the answer holds", () => {
    const cure = { seconds: 2_419_200, mode: "background" as const, label: "Cure" };
    const saved = [cure, fry];
    for (const timers of [[], [greens], [cure, fry], [cure, fry, greens], [fry, greens]]) {
      expect(applyAnnotations(withTimers(saved), answer(timers)).steps[0].timers).toBe(saved);
    }
  });

  it("ignores a wait over 24 hours", () => {
    expect(applyAnnotations(withTimers([]), answer([{ ...fry, seconds: 172_800 }, greens])).steps[0].timers).toEqual([greens]);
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
