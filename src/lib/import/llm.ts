import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { TECHNIQUES, type Step } from "@/lib/recipe/types";
import { buildDraft, buildIngredients, noteRepeatedIngredients, type DraftInput } from "./draft";
import { attachUnusedIngredients, createStepContext } from "./steps";
import type { RecipeDraft } from "./types";

export const LLM_MODELS = { haiku: "claude-haiku-5-5", sonnet: "claude-sonnet-5-5", gemini: "gemini-3.8-flash", "gemini-lite": "gemini-3.5-flash-lite" } as const;
export type LlmModel = keyof typeof LLM_MODELS;

const StepsSchema = z.object({
  steps: z.array(
    z.object({
      text: z.string(),
      technique: z.enum(TECHNIQUES as [string, ...string[]]),
      heat: z.enum(["low", "medium", "high"]).nullable(),
      timer: z.object({ seconds: z.number().int(), mode: z.enum(["stay", "background"]), label: z.string() }).nullable(),
      cue: z.string().nullable(),
      uses: z.array(z.object({ ingredientId: z.string(), again: z.boolean() })),
    }),
  ),
});

export type LlmSteps = z.infer<typeof StepsSchema>;

export const LLM_SYSTEM = `You turn a recipe's written method into steps for a cooking app that walks a beginner through it one step at a time, with a picture of each step and a timer where there is a wait.

Rules for steps:
- Step text is copied from the recipe word for word. A step is one or more consecutive sentences of the original. Never rewrite, shorten or add words.
- Keep the recipe's own steps. Each original step is one step, kept whole, even when it has several sentences. Split an original step only when it moves between stations, such as cutting on the board and then cooking on the stove, or when it says it is cooking "in several stages:" and then lists additions to the same pan that each have their own time, which become one step per stage, each with its own timer. Paragraph breaks and lists of prep are not stages; never split an original step into single sentences.
- Leave out sentences that are not instructions: tips, stories, serving suggestions that are not actions, notes about the video.

Techniques. Pick the skill the step practises, judged from what happens in it, not from single words:
- chop, mince, slice: knife work on the board. slice is single cuts: slices, strips, slits, trimming ends, splitting open. chop is cutting into chunks or dice. mince is very fine.
- season: sprinkling or adding salt, sugar, sauces or spices onto food that is not cooking in that step.
- whisk: mixing anything together in a bowl, such as combining sauce ingredients, a slurry, beating or separating eggs. fold: shaping, wrapping and sealing dumplings, and folding batter. knead: dough.
- marinate: coating raw food in a marinade and leaving it.
- fry: any cooking in a wok with oil: heating the wok, stir-frying, tossing ingredients in it, and deep or shallow frying. saute: cooking in a flat pan with a little oil, such as pan-frying dumplings. sear: browning one side without moving.
- boil: cooking in, or bringing up, a pot or wok of boiling water or broth, including blanching and parboiling. simmer: gentle bubbling of a sauce, braise or soup, steaming over water, and cooking in a little water under a lid.
- drain: draining, rinsing, soaking or straining.
- roast, bake, broil: in the oven.
- rest: waiting, cooling or setting aside. chill: in the fridge or freezer. plate: transferring to a serving dish, garnishing and serving.
A rice cooker or steamer step that is a wait is rest unless the step is about the boiling water.

Heat is the stove heat named or clearly implied for the step, else null.
Timer: only when the step names a duration to wait or cook. seconds is the duration (the upper end of a range); mode is "background" when the cook can move on to other steps during it (marinating, soaking, simmering for a long time, the oven), otherwise "stay". label is two to four words, like "Simmer the sauce".
Cue: a short sensory sign the step is done, taken from the text ("until golden brown" becomes "Golden brown"), else null.
Uses: the ingredients this step adds or works on, by id from the list. again is true when the ingredient was already used in an earlier step and comes back (for example, beef returned to the wok).`;

function userPrompt(input: DraftInput, ingredients: RecipeDraft["ingredients"]): string {
  const ings = ingredients.map((i) => `${i.id}: ${[i.quantity, i.unit, i.name].filter((x) => x !== null && x !== "").join(" ")}${i.note ? ` (${i.note})` : ""}`);
  const steps = input.steps.map((s, i) => `${i + 1}. ${s.name ? `[${s.name}] ` : ""}${s.text}`);
  return `Recipe: ${input.title}\n\nIngredients:\n${ings.join("\n")}\n\nMethod:\n${steps.join("\n")}`;
}

/** Asks a model for the steps of a recipe. Ingredients and times still come from the rule-based parser. */
export async function requestLlmSteps(input: DraftInput, model: LlmModel): Promise<LlmSteps> {
  const prompt = userPrompt(input, buildDraft(input).ingredients);
  return model === "haiku" || model === "sonnet" ? requestClaude(prompt, input.title, model) : requestGemini(prompt, input.title, model);
}

async function requestGemini(prompt: string, title: string, model: "gemini" | "gemini-lite"): Promise<LlmSteps> {
  const schema = z.toJSONSchema(StepsSchema);
  delete schema.$schema;
  // The free tier often answers 503 (busy) or 429 (rate limit), so retry patiently.
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, httpOptions: { retryOptions: { attempts: 8, initialDelay: 5 } } });
  const response = await ai.models.generateContent({
    model: LLM_MODELS[model],
    contents: prompt,
    config: { systemInstruction: LLM_SYSTEM, responseMimeType: "application/json", responseJsonSchema: schema },
  });
  const parsed = StepsSchema.safeParse(JSON.parse(response.text ?? "null"));
  if (!parsed.success) throw new Error(`Gemini's answer for "${title}" did not match the schema (${response.candidates?.[0]?.finishReason})`);
  return parsed.data;
}

async function requestClaude(prompt: string, title: string, model: "haiku" | "sonnet"): Promise<LlmSteps> {
  const response = await new Anthropic().beta.messages.parse({
    model: LLM_MODELS[model],
    max_tokens: 16000,
    // Haiku has no server-side fallback model.
    ...(model === "sonnet" && { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }),
    output_config: { effort: "medium", format: betaZodOutputFormat(StepsSchema) },
    system: LLM_SYSTEM,
    messages: [{ role: "user", content: prompt }],
  });
  if (response.stop_reason === "refusal") throw new Error(`Claude declined to structure "${title}"`);
  if (!response.parsed_output) throw new Error(`Claude's answer for "${title}" did not match the schema (${response.stop_reason})`);
  return response.parsed_output;
}

/** The live importer: Haiku splits and labels the steps, and the rule-based parser takes over when the API can't be reached. */
export async function draftWithLlm(input: DraftInput): Promise<RecipeDraft> {
  if (!process.env.ANTHROPIC_API_KEY || !input.steps.length) return buildDraft(input);
  try {
    return draftFromLlmSteps(input, await requestLlmSteps(input, "haiku"));
  } catch (error) {
    console.error("LLM import failed; using the rule-based importer", error);
    return buildDraft(input);
  }
}

export function draftFromLlmSteps(input: DraftInput, out: LlmSteps): RecipeDraft {
  const base = buildDraft(input);
  if (!out.steps.length) return base;
  const ingredients = buildIngredients(input.ingredientLines);
  const ids = new Set(ingredients.map((i) => i.id));
  const warnings = [...(input.warnings ?? [])];
  if (!ingredients.length) warnings.push("No ingredients were found.");
  const source = input.steps.map((s) => s.text).join(" ").replace(/\s+/g, " ");
  out.steps.forEach((s, n) => {
    if (!source.includes(s.text.replace(/\s+/g, " "))) warnings.push(`Step ${n + 1} is not word for word from the recipe`);
  });
  const steps: Step[] = out.steps.map((s, n) => {
    const unknown = s.uses.filter((u) => !ids.has(u.ingredientId));
    if (unknown.length) warnings.push(`Step ${n + 1} named unknown ingredients: ${unknown.map((u) => u.ingredientId).join(", ")}`);
    return {
      text: s.text,
      technique: s.technique as Step["technique"],
      ...(s.heat && { heat: s.heat }),
      ...(s.timer && s.timer.seconds > 0 && { timer: s.timer }),
      ...(s.cue && { cue: s.cue }),
      uses: s.uses.filter((u) => ids.has(u.ingredientId)).map((u) => (u.again ? { ingredientId: u.ingredientId, portion: 0 } : { ingredientId: u.ingredientId })),
    };
  });
  const context = createStepContext();
  for (const step of steps) for (const use of step.uses) context.used.add(use.ingredientId);
  attachUnusedIngredients(steps, ingredients, context);
  noteRepeatedIngredients(ingredients, steps);
  return { ...base, ingredients, steps, warnings: [...warnings, ...context.warnings] };
}
