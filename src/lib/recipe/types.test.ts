import { describe, expect, it } from "vitest";
import { titleOf, type Step, type StepTimer } from "./types";

const sauce: StepTimer = { seconds: 600, mode: "background", label: "Simmer the sauce" };
const step = (extra: Partial<Step>): Step => ({ text: "Cook it.", technique: "saute", timers: [], uses: [], ...extra });

describe("titleOf", () => {
  it("prefers the step's own title", () => {
    expect(titleOf(step({ title: "Fry garlic and chilies", timers: [sauce] }))).toBe("Fry garlic and chilies");
  });

  it("falls back to the label of the only timer", () => {
    expect(titleOf(step({ timers: [sauce] }))).toBe("Simmer the sauce");
  });

  it("names the technique when there are two timers and no title", () => {
    expect(titleOf(step({ timers: [sauce, { ...sauce, label: "Pasta" }] }))).toBe("Sauté");
  });

  it("names the technique when there is no title and no named timer", () => {
    expect(titleOf(step({}))).toBe("Sauté");
    expect(titleOf(step({ timers: [{ ...sauce, label: "" }] }))).toBe("Sauté");
  });
});
