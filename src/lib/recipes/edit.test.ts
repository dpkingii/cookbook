import { describe, expect, it } from "vitest";
import { blankIngredient, blankStep, blankTimer, emptyForm, type FormState, type IngredientForm } from "./form";
import {
  addStepTimer,
  guessStep,
  ingredientsFromLines,
  moveItem,
  removeIngredient,
  removeStepTimer,
  setIngredientName,
  setIngredientToken,
  setUse,
  updateStepTimer,
} from "./edit";

const ing = (id: string, name = id): IngredientForm => ({
  id,
  name,
  quantity: "",
  unit: "",
  note: "",
  token: { shape: "round", color: "#c9bfae" },
  tokenLocked: false,
});

describe("moveItem", () => {
  it("moves an item up and down", () => {
    expect(moveItem(["a", "b", "c"], 2, 1)).toEqual(["a", "c", "b"]);
    expect(moveItem(["a", "b", "c"], 0, 1)).toEqual(["b", "a", "c"]);
  });

  it("returns the same array when the move falls off an end", () => {
    const list = ["a", "b"];
    expect(moveItem(list, 0, -1)).toBe(list);
    expect(moveItem(list, 1, 2)).toBe(list);
  });

  it("does not mutate", () => {
    const list = ["a", "b"];
    moveItem(list, 0, 1);
    expect(list).toEqual(["a", "b"]);
  });
});

describe("ingredient token autofill", () => {
  it("follows the name until the person picks a token", () => {
    let row = setIngredientName(ing("x", ""), "soy sauce");
    expect(row.token.shape).toBe("liquid");
    row = setIngredientToken(row, { shape: "cube", color: "#ffffff" });
    row = setIngredientName(row, "tomato");
    expect(row.token).toEqual({ shape: "cube", color: "#ffffff" });
    expect(row.name).toBe("tomato");
  });
});

describe("removeIngredient", () => {
  it("also removes its uses from every step", () => {
    const form: FormState = { ...emptyForm(), ingredients: [blankIngredient()], steps: [blankStep()] };
    form.ingredients = [ing("a"), ing("b")];
    form.steps[0].uses = [{ ingredientId: "a" }, { ingredientId: "b" }];
    const next = removeIngredient(form, "a");
    expect(next.ingredients.map((i) => i.id)).toEqual(["b"]);
    expect(next.steps[0].uses).toEqual([{ ingredientId: "b" }]);
  });
});

describe("setUse", () => {
  const step = blankStep();

  it("adds, switches to 'used earlier' and removes a use", () => {
    let uses = setUse(step, "a", "new").uses;
    expect(uses).toEqual([{ ingredientId: "a" }]);
    uses = setUse({ ...step, uses }, "a", "earlier").uses;
    expect(uses).toEqual([{ ingredientId: "a", portion: 0 }]);
    uses = setUse({ ...step, uses }, "a", "new").uses;
    expect(uses).toEqual([{ ingredientId: "a" }]);
    uses = setUse({ ...step, uses }, "a", "off").uses;
    expect(uses).toEqual([]);
  });

  it("keeps a partial portion when it is unchanged", () => {
    const partial = { ...step, uses: [{ ingredientId: "a", portion: 0.5 }] };
    expect(setUse(partial, "a", "new").uses).toEqual([{ ingredientId: "a", portion: 0.5 }]);
  });
});

describe("ingredientsFromLines", () => {
  it("parses pasted lines into rows with guessed tokens and unique ids", () => {
    const rows = ingredientsFromLines("2 tbsp soy sauce\n\n1 clove garlic, minced\n2 tbsp soy sauce", ["soy-sauce"]);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({ quantity: "2", unit: "tbsp", name: "soy sauce" });
    expect(rows[0].token.shape).toBe("liquid");
    expect(rows[1]).toMatchObject({ name: "garlic", note: "minced" });
    expect(new Set([...rows.map((r) => r.id), "soy-sauce"]).size).toBe(4);
  });
});

describe("guessStep", () => {
  it("re-detects technique, heat and timer from the text", () => {
    const step = { ...blankStep(), text: "Simmer the sauce over low heat for 10 minutes." };
    const guessed = guessStep(step);
    expect(guessed.technique).toBe("simmer");
    expect(guessed.heat).toBe("low");
    expect(guessed.timers.map((t) => [t.minutes, t.seconds])).toEqual([["10", "0"]]);
  });

  it("leaves the timer alone when the text names no duration", () => {
    const step = { ...blankStep(), text: "Chop the onion.", timers: [{ ...blankTimer(), minutes: "3" }] };
    const guessed = guessStep(step);
    expect(guessed.technique).toBe("chop");
    expect(guessed.timers).toEqual(step.timers);
  });

  it("replaces only the first timer", () => {
    const timers = [{ ...blankTimer(), minutes: "3" }, { ...blankTimer(), minutes: "20" }];
    const guessed = guessStep({ ...blankStep(), text: "Simmer for 10 minutes.", timers });
    expect(guessed.timers.map((t) => t.minutes)).toEqual(["10", "20"]);
  });

  it("keeps a timer name the person typed, but renews one it guessed itself", () => {
    const text = "Simmer the sauce for 10 minutes.";
    const typed = { ...blankTimer(), minutes: "3", label: "My sauce" };
    expect(guessStep({ ...blankStep(), text, timers: [typed] }).timers[0]).toMatchObject({ minutes: "10", label: "My sauce" });

    const guessed = guessStep({ ...blankStep(), text });
    const name = guessed.timers[0].label;
    expect(name).not.toBe("");
    const again = guessStep({ ...guessed, text: "Boil the noodles for 8 minutes." });
    expect(again.timers[0].minutes).toBe("8");
    expect(again.timers[0].label).not.toBe(name);
  });
});

describe("a step's picture", () => {
  const step = { ...blankStep(), uses: [{ ingredientId: "onion" }], scene: { vessel: "pan" as const, contents: ["oil", "onion"] } };

  it("gains and loses ingredients along with the step", () => {
    expect(setUse(step, "salt", "new").scene?.contents).toEqual(["oil", "onion", "salt"]);
    expect(setUse(step, "onion", "off").scene?.contents).toEqual(["oil"]);
  });

  it("keeps its contents when a used ingredient only changes how it is used", () => {
    expect(setUse({ ...step, scene: { ...step.scene, contents: ["oil"] } }, "onion", "earlier").scene?.contents).toEqual(["oil"]);
  });

  it("loses an ingredient removed from the recipe, even one the step doesn't use", () => {
    const form = removeIngredient({ ...emptyForm(), ingredients: [ing("oil"), ing("onion")], steps: [step] }, "oil");
    expect(form.steps[0].scene?.contents).toEqual(["onion"]);
  });
});

describe("a step's timers", () => {
  const first = { ...blankTimer(), minutes: "3", label: "Garlic" };
  const second = { ...blankTimer(), minutes: "20", label: "Sauce" };
  const empty = { ...emptyForm(), steps: [blankStep()] };
  const form: FormState = {
    ...empty,
    steps: [
      { ...empty.steps[0], key: "a", timers: [first, second] },
      { ...empty.steps[0], key: "b", timers: [first] },
    ],
  };

  it("adds a blank one after the others", () => {
    const next = addStepTimer(form, "a");
    expect(next.steps[0].timers.slice(0, 2)).toEqual([first, second]);
    expect(next.steps[0].timers[2]).toMatchObject({ minutes: "", seconds: "", mode: "stay", label: "" });
    expect(next.steps[0].timers[2].key).not.toBe(second.key);
    expect(next.steps[1]).toBe(form.steps[1]);
    expect(form.steps[0].timers).toHaveLength(2);
  });

  it("removes only the one asked for", () => {
    const next = removeStepTimer(form, "a", first.key);
    expect(next.steps[0].timers).toEqual([second]);
    expect(next.steps[1]).toBe(form.steps[1]);
    expect(form.steps[0].timers).toHaveLength(2);
  });

  it("changes only the one asked for", () => {
    const next = updateStepTimer(form, "a", second.key, { minutes: "25", mode: "background" });
    expect(next.steps[0].timers).toEqual([first, { ...second, minutes: "25", mode: "background" }]);
    expect(next.steps[1]).toBe(form.steps[1]);
    expect(form.steps[0].timers[1]).toBe(second);
  });
});
