import { afterEach, describe, expect, it, vi } from "vitest";
import { buildDraft, type DraftInput } from "./draft";
import { draftFromLlmSteps, draftWithLlm } from "./llm";

vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    beta = { messages: { parse: () => Promise.reject(new Error("overloaded")) } };
  },
}));

const input: DraftInput = {
  title: "Garlic greens",
  ingredientLines: ["2 cloves garlic", "1 lb greens"],
  steps: [{ text: "Mince the garlic. Heat oil in a wok and fry the garlic for 30 seconds." }, { text: "Add the greens and toss." }],
};

const step = (text: string, extra: object = {}) => ({ text, technique: "fry", heat: null, timer: null, cue: null, uses: [], ...extra });

describe("draftFromLlmSteps", () => {
  it("maps Claude's steps onto the parsed ingredients", () => {
    const draft = draftFromLlmSteps(input, {
      steps: [
        step("Mince the garlic.", { technique: "mince", uses: [{ ingredientId: "garlic", again: false }] }),
        step("Heat oil in a wok and fry the garlic for 30 seconds.", {
          heat: "high",
          timer: { seconds: 30, mode: "stay", label: "Fry the garlic" },
          uses: [{ ingredientId: "garlic", again: true }],
        }),
      ],
    });
    expect(draft.steps.map((s) => s.technique)).toEqual(["mince", "fry"]);
    expect(draft.steps[0]).not.toHaveProperty("heat");
    expect(draft.steps[1].timer).toEqual({ seconds: 30, mode: "stay", label: "Fry the garlic" });
    expect(draft.steps[1].uses).toEqual([{ ingredientId: "garlic", portion: 0 }]);
    expect(draft.warnings).toEqual([]);
  });

  it("drops unknown ingredients and flags rewritten text", () => {
    const draft = draftFromLlmSteps(input, { steps: [step("Toss in the greens.", { uses: [{ ingredientId: "kale", again: false }] })] });
    expect(draft.steps[0].uses).toEqual([]);
    expect(draft.warnings).toEqual(["Step 1 is not word for word from the recipe", "Step 1 named unknown ingredients: kale"]);
  });
});

describe("draftWithLlm", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("uses the rule-based importer when there is no API key", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect(await draftWithLlm(input)).toEqual(buildDraft(input));
  });

  it("falls back to the rule-based importer when the request fails", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test");
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await draftWithLlm(input)).toEqual(buildDraft(input));
  });
});
