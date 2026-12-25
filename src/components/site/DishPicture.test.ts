import { describe, expect, it } from "vitest";
import type { Ingredient, Step, Vessel } from "@/lib/recipe/types";
import { DishPicture } from "./DishPicture";

const ingredients: Ingredient[] = [
  { id: "egg", name: "egg", quantity: 1, unit: null, token: { shape: "round", color: "#f2d544" } },
  { id: "water", name: "warm water", quantity: 1, unit: "cup", token: { shape: "liquid", color: "#a9cfe0" } },
];
const step = (text: string, vessel: Vessel, contents: string[]): Step => ({ text, technique: "rest", timers: [], uses: [], scene: { vessel, contents } });
const drawn = (steps: Step[]) => DishPicture({ recipe: { ingredients, steps } }).props.children?.props.scene.step.text ?? null;

describe("DishPicture", () => {
  it("draws the last step whose vessel shows food, passing over empty vessels and plain water", () => {
    const steps = [step("Whisk", "bowl", ["egg"]), step("Fry", "pan", ["egg"]), step("Rinse", "bowl", ["water"]), step("Wait", "none", ["egg"]), step("Wipe", "board", [])];
    expect(drawn(steps)).toBe("Fry");
  });

  it("leaves a plain tile when there is nothing to draw", () => {
    expect(drawn([])).toBeNull();
    expect(drawn([step("Preheat the oven", "none", [])])).toBeNull();
  });
});
