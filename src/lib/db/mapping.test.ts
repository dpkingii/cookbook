import { describe, expect, it } from "vitest";
import { buildRecipeRows, toStoredRecipe } from "./mapping";
import type { RecipeInput, RecipeRow } from "./mapping";

const ING_A = "11111111-1111-4111-8111-111111111111";
const ING_B = "22222222-2222-4222-8222-222222222222";

const row: RecipeRow = {
  id: "99999999-9999-4999-8999-999999999999",
  userId: null,
  cuisineId: null,
  title: "Toast",
  description: null,
  difficulty: "easy",
  prepMinutes: 1,
  cookMinutes: 3,
  servings: 2,
  imageUrl: null,
  sourceName: "Nan",
  sourceUrl: "https://example.com/toast",
  isPublic: true,
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
  cuisine: null,
  favoritedBy: [{ id: "f" }],
  ingredients: [
    {
      id: ING_A,
      recipeId: "r",
      position: 0,
      name: "bread",
      quantity: 2,
      unit: "slice",
      note: null,
      tokenShape: "cube",
      tokenColor: "#c90",
    },
  ],
  steps: [
    {
      id: "s1",
      recipeId: "r",
      position: 0,
      title: "Toast the bread",
      text: "Toast it",
      technique: "broil",
      heat: "high",
      timerSeconds: null,
      timerMode: null,
      timerLabel: null,
      cue: null,
      vessel: "oven",
      contents: [ING_A],
      ingredients: [
        { id: "u1", stepId: "s1", ingredientId: ING_A, portion: 1, note: null },
        { id: "u2", stepId: "s1", ingredientId: ING_B, portion: 0.5, note: "half" },
      ],
      timers: [
        { id: "t1", stepId: "s1", position: 0, seconds: 90, mode: "stay", label: "Toasting" },
        { id: "t2", stepId: "s1", position: 1, seconds: 30, mode: "background", label: "Cooling" },
      ],
    },
    {
      id: "s2",
      recipeId: "r",
      position: 1,
      title: null,
      text: "Serve",
      technique: "plate",
      heat: null,
      timerSeconds: null,
      timerMode: null,
      timerLabel: null,
      cue: "golden",
      vessel: null,
      contents: [],
      ingredients: [],
      timers: [],
    },
  ],
};

describe("toStoredRecipe", () => {
  const recipe = toStoredRecipe(row);

  it("fills defaults for missing columns", () => {
    expect(recipe.description).toBe("");
    expect(recipe.cuisine).toBe("Other");
    expect(recipe.source).toEqual({ name: "Nan", url: "https://example.com/toast" });
  });

  it("keeps ingredient uuids and omits portion 1", () => {
    expect(recipe.ingredients[0]).toMatchObject({ id: ING_A, note: undefined, token: { shape: "cube", color: "#c90" } });
    expect(recipe.steps[0].uses).toEqual([
      { ingredientId: ING_A, portion: undefined, note: undefined },
      { ingredientId: ING_B, portion: 0.5, note: "half" },
    ]);
  });

  it("maps timers, titles and optional step fields", () => {
    expect(recipe.steps[0].timers).toEqual([
      { seconds: 90, mode: "stay", label: "Toasting" },
      { seconds: 30, mode: "background", label: "Cooling" },
    ]);
    expect(recipe.steps[0].title).toBe("Toast the bread");
    expect(recipe.steps[0].heat).toBe("high");
    expect(recipe.steps[1]).toMatchObject({ title: undefined, timers: [], heat: undefined, cue: "golden" });
  });

  it("reads the step's old timer columns only when it has no timer rows", () => {
    const old = { timerSeconds: 60, timerMode: "background" as const, timerLabel: null };
    const [both, onlyOld] = toStoredRecipe({ ...row, steps: row.steps.map((step) => ({ ...step, ...old })) }).steps;
    expect(both.timers.map((t) => t.label)).toEqual(["Toasting", "Cooling"]);
    expect(onlyOld.timers).toEqual([{ seconds: 60, mode: "background", label: "" }]);
  });

  it("leaves out a saved timer over 24 hours and shortens a long name, so a cook of the recipe can be saved", () => {
    const timers = [
      { ...row.steps[0].timers[0], seconds: 86_401 },
      { ...row.steps[0].timers[1], seconds: 86_400, label: "x".repeat(201) },
    ];
    const [step] = toStoredRecipe({ ...row, steps: [{ ...row.steps[0], timers }] }).steps;
    expect(step.timers).toEqual([{ seconds: 86_400, mode: "background", label: "x".repeat(200) }]);
  });

  it("reads a step's picture, and leaves it out when the stage should guess", () => {
    expect(recipe.steps[0].scene).toEqual({ vessel: "oven", contents: [ING_A] });
    expect(recipe.steps[1].scene).toBeUndefined();
  });

  it("carries ownership and viewer state", () => {
    expect(recipe).toMatchObject({ ownerId: null, isPublic: true, favorited: true });
  });
});

const input: RecipeInput = {
  title: " Pasta ",
  description: "",
  cuisine: "Italian",
  difficulty: "medium",
  servings: 2,
  prepMinutes: 5,
  cookMinutes: 10,
  ingredients: [
    { id: "pasta", name: "pasta", quantity: 200, unit: "g", token: { shape: "strand", color: "#eb5" } },
    { id: "salt", name: "salt", quantity: null, unit: null, token: { shape: "grain", color: "#fff" } },
  ],
  steps: [
    {
      text: "Boil",
      technique: "boil",
      title: " Boil the pasta ",
      timers: [
        { seconds: 600, mode: "stay", label: "Boil" },
        { seconds: 60, mode: "background", label: "Steam dry" },
      ],
      uses: [{ ingredientId: "pasta" }, { ingredientId: "salt", portion: 0.25 }],
    },
  ],
};

describe("buildRecipeRows", () => {
  it("replaces slug ids with fresh uuids and rewires step uses", () => {
    const rows = buildRecipeRows(input, "rid");
    const [pasta, salt] = rows.ingredients;
    expect(pasta.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(pasta.id).not.toBe("pasta");
    expect(rows.ingredients.every((i) => i.recipeId === "rid")).toBe(true);
    expect(rows.uses.map((u) => u.ingredientId)).toEqual([pasta.id, salt.id]);
    expect(rows.uses.map((u) => u.portion)).toEqual([1, 0.25]);
    expect(rows.uses.every((u) => u.stepId === rows.steps[0].id)).toBe(true);
  });

  it("rewires the picture's contents to the fresh uuids", () => {
    const rows = buildRecipeRows({ ...input, steps: [{ ...input.steps[0], scene: { vessel: "pot", contents: ["salt"] } }] }, "rid");
    expect(rows.steps[0]).toMatchObject({ vessel: "pot", contents: [rows.ingredients[1].id] });
  });

  it("trims the title and keeps order as position", () => {
    const rows = buildRecipeRows(input, "rid");
    expect(rows.fields.title).toBe("Pasta");
    expect(rows.ingredients.map((i) => i.position)).toEqual([0, 1]);
  });

  it("saves a step's title and its timers in order, leaving the old timer columns alone", () => {
    const rows = buildRecipeRows(input, "rid");
    const stepId = rows.steps[0].id;
    expect(rows.steps[0].title).toBe("Boil the pasta");
    expect(rows.steps[0]).not.toHaveProperty("timerSeconds");
    expect(rows.timers).toEqual([
      { stepId, position: 0, seconds: 600, mode: "stay", label: "Boil" },
      { stepId, position: 1, seconds: 60, mode: "background", label: "Steam dry" },
    ]);
  });

  it("saves a blank title as none", () => {
    expect(buildRecipeRows({ ...input, steps: [{ ...input.steps[0], title: "  " }] }, "rid").steps[0].title).toBeNull();
  });

  it("falls back to the Other cuisine", () => {
    expect(buildRecipeRows({ ...input, cuisine: "  " }, "rid").cuisineName).toBe("Other");
  });

  it.each([
    ["empty title", { ...input, title: "  " }, /Title is required/],
    ["no steps", { ...input, steps: [] }, /at least one step/],
    [
      "unknown ingredient",
      { ...input, steps: [{ ...input.steps[0], uses: [{ ingredientId: "ghost" }] }] },
      /unknown ingredient "ghost"/,
    ],
    [
      "unknown ingredient in a picture",
      { ...input, steps: [{ ...input.steps[0], scene: { vessel: "pot" as const, contents: ["ghost"] } }] },
      /shows unknown ingredient "ghost"/,
    ],
    [
      "zero timer",
      { ...input, steps: [{ ...input.steps[0], timers: [{ seconds: 0, mode: "stay" as const, label: "x" }] }] },
      /Timer must be longer/,
    ],
    [
      "a timer over 24 hours",
      { ...input, steps: [{ ...input.steps[0], timers: [{ seconds: 86_401, mode: "stay" as const, label: "x" }] }] },
      /Timer can run for 24 hours at most/,
    ],
    [
      "a long timer name",
      { ...input, steps: [{ ...input.steps[0], timers: [{ seconds: 60, mode: "stay" as const, label: "x".repeat(201) }] }] },
      /Timer name can have 200 characters at most/,
    ],
    [
      "duplicate ingredient id",
      { ...input, ingredients: [input.ingredients[0], input.ingredients[0]] },
      /Duplicate ingredient id/,
    ],
  ])("rejects %s with a readable error", (_name, bad, message) => {
    expect(() => buildRecipeRows(bad, "rid")).toThrow(message);
  });
});
