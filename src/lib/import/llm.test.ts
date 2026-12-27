import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildDraft, type DraftInput } from "./draft";
import { draftFromLlmSteps, draftWithLlm } from "./llm";

const parse = vi.hoisted(() => vi.fn(() => Promise.reject(new Error("overloaded"))));

vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    beta = { messages: { parse } };
  },
}));

const input: DraftInput = {
  title: "Garlic greens",
  ingredientLines: ["2 cloves garlic", "1 lb greens"],
  steps: [{ text: "Mince the garlic. Heat oil in a wok and fry the garlic for 30 seconds." }, { text: "Add the greens and toss." }],
};

const step = (text: string, extra: object = {}) => ({ text, title: "", technique: "fry", heat: null, timers: [], cue: null, uses: [], vessel: "pan" as const, contents: [], ...extra });

describe("draftFromLlmSteps", () => {
  it("maps Claude's steps onto the parsed ingredients", () => {
    const draft = draftFromLlmSteps(input, {
      ingredients: [],
      steps: [
        step("Mince the garlic.", { technique: "mince", uses: [{ ingredientId: "garlic", again: false }] }),
        step("Heat oil in a wok and fry the garlic for 30 seconds.", {
          heat: "high",
          timers: [{ seconds: 30, mode: "stay", label: "Fry the garlic" }],
          uses: [{ ingredientId: "garlic", again: true }, { ingredientId: "greens", again: false }],
        }),
      ],
    });
    expect(draft.steps.map((s) => s.technique)).toEqual(["mince", "fry"]);
    expect(draft.steps[0]).not.toHaveProperty("heat");
    expect(draft.steps[1].timers).toEqual([{ seconds: 30, mode: "stay", label: "Fry the garlic" }]);
    expect(draft.steps[1].uses).toEqual([{ ingredientId: "garlic", portion: 0 }, { ingredientId: "greens" }]);
    expect(draft.warnings).toEqual([]);
  });

  it("keeps every wait in a step, in order", () => {
    const timers = [
      { seconds: 30, mode: "stay", label: "Fry the garlic" },
      { seconds: 120, mode: "stay", label: "Cook the greens" },
    ];
    const draft = draftFromLlmSteps(input, { ingredients: [], steps: [step("Add the greens and toss.", { timers })] });
    expect(draft.steps[0].timers).toEqual(timers);
  });

  it("leaves out a wait over 24 hours, saying so, and shortens a long name", () => {
    const timers = [
      { seconds: 172_800, mode: "background", label: "Chill" },
      { seconds: 60, mode: "stay", label: "x".repeat(300) },
    ];
    const draft = draftFromLlmSteps(input, { ingredients: [], steps: [step("Add the greens and toss.", { timers })] });
    expect(draft.steps[0].timers).toEqual([{ seconds: 60, mode: "stay", label: "x".repeat(200) }]);
    expect(draft.warnings).toContain("Step 1 has a wait of more than 24 hours, too long for a timer");
  });

  it("does the same without a model", () => {
    const draft = buildDraft({ ...input, steps: [{ text: "Marinate the greens for 48 hours." }] });
    expect(draft.steps[0].timers).toEqual([]);
    expect(draft.cookMinutes).toBe(0);
    expect(draft.warnings).toContain("Step 1 has a wait of more than 24 hours, too long for a timer");
  });

  it("keeps a title made of the recipe's words and drops any other", () => {
    const draft = draftFromLlmSteps(input, { ingredients: [], steps: [step("Mince the garlic.", { title: "Mince garlic." }), step("Add the greens and toss.", { title: "Wilt the spinach" })] });
    expect(draft.steps[0].title).toBe("Mince garlic");
    expect(draft.steps[1]).not.toHaveProperty("title");
  });

  it("drops unknown ingredients and flags rewritten text", () => {
    const draft = draftFromLlmSteps(input, { ingredients: [], steps: [step("Toss in the greens.", { uses: [{ ingredientId: "kale", again: false }] })] });
    expect(draft.steps[0].uses.map((u) => u.ingredientId)).toEqual(["garlic", "greens"]);
    expect(draft.warnings).toEqual([
      "Step 1 is not word for word from the recipe",
      "Step 1 named unknown ingredients: kale",
      '"garlic" isn\'t mentioned in any step, so it was added to step 1.',
      '"greens" isn\'t mentioned in any step, so it was added to step 1.',
    ]);
  });

  it("judges unused ingredients by Claude's steps, not the rule-based ones", () => {
    const parsed: DraftInput = { ...input, ingredientLines: ["2 cloves garlic", "1 lb greens", "1 red pepper"], steps: [{ text: "Fry the garlic and greens." }] };
    const draft = draftFromLlmSteps(parsed, {
      ingredients: [],
      steps: [step("Fry the garlic and greens.", { uses: [{ ingredientId: "garlic", again: false }, { ingredientId: "greens", again: false }, { ingredientId: "red-pepper", again: false }] })],
    });
    expect(draft.warnings).toEqual([]);
  });

  it("adds an ingredient Claude's steps never use to a step, and says so", () => {
    const draft = draftFromLlmSteps(input, { ingredients: [], steps: [step("Mince the garlic.", { technique: "mince", uses: [{ ingredientId: "garlic", again: false }] }), step("Add the greens and toss.", { uses: [] })] });
    expect(draft.steps[0].uses.map((u) => u.ingredientId)).toEqual(["garlic", "greens"]);
    expect(draft.warnings).toEqual(['"greens" isn\'t mentioned in any step, so it was added to step 1.']);
  });

  it("keeps the picture Claude describes, without ingredients that don't exist", () => {
    const draft = draftFromLlmSteps(input, {
      ingredients: [],
      steps: [step("Add the greens and toss.", { vessel: "pot", contents: ["garlic", "greens", "greens", "kale"] })],
    });
    expect(draft.steps[0].scene).toEqual({ vessel: "pot", contents: ["garlic", "greens"] });
  });

  it("takes a plainer ingredient name only when its words are in the recipe's line", () => {
    const parsed: DraftInput = { ...input, ingredientLines: ["1 red, yellow or orange bell pepper", "1 lb greens"] };
    const draft = draftFromLlmSteps(parsed, { ingredients: [{ id: "red", name: "bell pepper" }, { id: "greens", name: "kale" }], steps: [step("Add the greens and toss.")] });
    expect(draft.ingredients.map((i) => i.name)).toEqual(["bell pepper", "greens"]);
  });

  it("keeps what a shorter name would lose: powders, dried herbs and how food was cut", () => {
    const parsed: DraftInput = { ...input, ingredientLines: ["1 tsp chicken bouillon powder", "1 tsp dried thyme", "2 tbsp minced fresh ginger"] };
    const names = [{ id: "chicken-bouillon-powder", name: "chicken" }, { id: "dried-thyme", name: "thyme" }, { id: "minced-fresh-ginger", name: "ginger" }];
    const draft = draftFromLlmSteps(parsed, { ingredients: names, steps: [step("Add the greens and toss.")] });
    expect(draft.ingredients.map((i) => [i.name, i.note])).toEqual([["chicken bouillon powder", undefined], ["dried thyme", undefined], ["ginger", "minced"]]);
  });

  it("numbers repeated ingredients by Claude's steps", () => {
    const parsed: DraftInput = { ...input, ingredientLines: ["1 tsp salt", "0.5 tsp salt"], steps: [{ text: "Salt the water. Boil the noodles. Toss with salt." }] };
    const draft = draftFromLlmSteps(parsed, {
      ingredients: [],
      steps: [
        step("Salt the water.", { uses: [{ ingredientId: "salt", again: false }] }),
        step("Boil the noodles.", { technique: "boil", uses: [] }),
        step("Toss with salt.", { uses: [{ ingredientId: "salt-2", again: false }] }),
      ],
    });
    expect(draft.ingredients.map((i) => i.note)).toEqual(["for step 1", "for step 3"]);
  });
});

describe("draftWithLlm", () => {
  const take = vi.fn(async (): Promise<{ refused?: string }> => ({}));
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllEnvs());

  it("uses the rule-based importer when there is no API key, and counts nothing", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect(await draftWithLlm(input, take)).toEqual(buildDraft(input));
    expect(take).not.toHaveBeenCalled();
  });

  it("makes no paid request when refused, and says so", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test");
    take.mockResolvedValueOnce({ refused: "Used up" });
    const draft = await draftWithLlm(input, take);
    expect(draft.steps).toEqual(buildDraft(input).steps);
    expect(draft.warnings).toContain("Used up");
    expect(parse).not.toHaveBeenCalled();
  });

  it("makes no paid request when the count can't be taken", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test");
    vi.spyOn(console, "error").mockImplementation(() => {});
    take.mockRejectedValueOnce(new Error("database down"));
    expect(await draftWithLlm(input, take)).toEqual(buildDraft(input));
    expect(parse).not.toHaveBeenCalled();
  });

  it("does not pay for a page far longer than a recipe", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test");
    await draftWithLlm({ ...input, steps: [{ text: "Stir the greens. ".repeat(5000) }] }, take);
    expect([take.mock.calls.length, parse.mock.calls.length]).toEqual([0, 0]);
  });

  it("falls back to the rule-based importer when the request fails", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test");
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await draftWithLlm(input, take)).toEqual(buildDraft(input));
    expect(parse).toHaveBeenCalledOnce();
  });
});
