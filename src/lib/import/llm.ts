import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { TECHNIQUES, VESSELS, type Ingredient, type Step } from "@/lib/recipe/types";
import { acceptTitle } from "./annotate";
import { buildDraft, limitTimers, noteRepeatedIngredients, parseIngredients, type DraftInput } from "./draft";
import { attachUnusedIngredients, createStepContext } from "./steps";
import { guessToken } from "./tokens";
import type { RecipeDraft } from "./types";

export const LLM_MODELS = { haiku: "claude-haiku-5-5", sonnet: "claude-sonnet-5-5", gemini: "gemini-3.8-flash", "gemini-lite": "gemini-3.5-flash-lite" } as const;
export type LlmModel = keyof typeof LLM_MODELS;

export const TimerSchema = z.object({ seconds: z.number().int(), mode: z.enum(["stay", "background"]), label: z.string() });

const StepsSchema = z.object({
  ingredients: z.array(z.object({ id: z.string(), name: z.string() })),
  steps: z.array(
    z.object({
      text: z.string(),
      title: z.string(),
      technique: z.enum(TECHNIQUES as [string, ...string[]]),
      heat: z.enum(["low", "medium", "high"]).nullable(),
      timers: z.array(TimerSchema),
      cue: z.string().nullable(),
      uses: z.array(z.object({ ingredientId: z.string(), again: z.boolean() })),
      vessel: z.enum(VESSELS),
      contents: z.array(z.string()),
    }),
  ),
});

export type LlmSteps = z.infer<typeof StepsSchema>;

export const TITLE_RULE = `Title: two to five words saying what the cook does in the step, an instruction in sentence case like "Fry garlic and chilies", using only words from the recipe.`;

export const TIMER_RULE = `Timers: only when the step names a duration to wait or cook. Every separate wait gets its own timer, in order; a step with none has an empty list. A range is one timer at its upper end. Alternatives such as "20 minutes, or 40 in the oven" are one timer, the first. A time that only describes something ("the 5 minute broth") is not a timer. seconds is the duration; mode is "background" when the cook can move on to other steps during it (marinating, soaking, simmering for a long time, the oven), otherwise "stay". label is two to four words, like "Simmer the sauce".`;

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
${TITLE_RULE}
${TIMER_RULE}
Cue: a short sensory sign the step is done, taken from the text ("until golden brown" becomes "Golden brown"), else null.
Uses: the ingredients this step adds or works on, by id from the list. again is true when the ingredient was already used in an earlier step and comes back (for example, beef returned to the wok).

The picture. It shows one vessel and the food in it, so follow the food through the recipe as you go.
Vessel: where the step's main action happens, judged from the whole recipe, not from the technique.
- board: cutting board, for knife work and for seasoning raw food. bowl: a mixing bowl, a marinade bag, a dish of sauce.
- pan: skillet, frying pan, or a wok used with oil. pot: saucepan, stockpot, Dutch oven, a wok of boiling water, a steamer. A soup, chili or stew that starts by frying onions in a pot is in the pot from that first step on.
- tray: a sheet pan or baking dish being filled or tossed outside the oven. oven: food in the oven, under the broiler or in an air fryer.
- cooker: rice cooker. microwave. plate: a serving dish or bowl, food set aside to rest, food in the fridge.
- none: no food to show, such as heating the oven, general advice, or storing leftovers.
A step with several actions gets the vessel of the longest or most important one.
Contents: the ids of every ingredient in that vessel during that action.
- Include what earlier steps put there and is still there, also as part of a mixture: a sauce poured into the wok brings its soy sauce and sugar, and a filled dumpling brings its filling and wrapper.
- Leave out food that was taken out, set aside or thrown away before this action, and food that is only added in a later step. A pan that was emptied starts empty.
- An action that only takes food out or throws it away shows the vessel without that food.
- When a step adds food and then takes it out at the end, include it: the picture shows the cooking.

Ingredients: for every id, the plain name of the food, using words from its line. Drop amounts, sizes and preparation, and keep the word that says what the food is: "1½ cups/6 ounces peeled, cubed butternut squash" is "butternut squash", "2 tablespoons walnut, almond or hazelnut oil" is "walnut oil", "1 green or red cabbage" is "cabbage".`;

function userPrompt(input: DraftInput): string {
  const ings = parseIngredients(input.ingredientLines).map(({ line, ingredient }) => `${ingredient.id}: ${line}`);
  const steps = input.steps.map((s, i) => `${i + 1}. ${s.name ? `[${s.name}] ` : ""}${s.text}`);
  return `Recipe: ${input.title}\n\nIngredients:\n${ings.join("\n")}\n\nMethod:\n${steps.join("\n")}`;
}

/** Asks a model for the steps of a recipe. Ingredients and times still come from the rule-based parser. */
export async function requestLlmSteps(input: DraftInput, model: LlmModel): Promise<LlmSteps> {
  const prompt = userPrompt(input);
  return model === "haiku" || model === "sonnet" ? requestClaude(prompt, input.title, model, StepsSchema, LLM_SYSTEM) : requestGemini(prompt, input.title, model);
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

export async function requestClaude<T extends z.ZodType>(prompt: string, title: string, model: "haiku" | "sonnet", schema: T, system: string): Promise<z.infer<T>> {
  const response = await new Anthropic().beta.messages.parse({
    model: LLM_MODELS[model],
    // Haiku's thinking counts too, and a long recipe can spend 13,000 on it before writing any steps.
    max_tokens: 32000,
    // Haiku has no server-side fallback model.
    ...(model === "sonnet" && { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }),
    output_config: { effort: "low", format: betaZodOutputFormat(schema) },
    system,
    messages: [{ role: "user", content: prompt }],
  }, { timeout: 120_000 }); // Without a limit of its own, the SDK refuses this many tokens in one plain request.
  if (response.stop_reason === "refusal") throw new Error(`Claude declined to structure "${title}"`);
  if (!response.parsed_output) throw new Error(`Claude's answer for "${title}" did not match the schema (${response.stop_reason})`);
  return response.parsed_output;
}

/** Far longer than any recipe. A linked page can hold megabytes, and the model is paid by length. */
const MAX_PROMPT = 60_000;

/**
 * The live importer: Haiku splits and labels the steps, and the rule-based parser takes over when the API can't be
 * reached or `take` refuses. `take` is only asked when a paid request would follow.
 */
export async function draftWithLlm(input: DraftInput, take: () => Promise<{ refused?: string }>): Promise<RecipeDraft> {
  if (!process.env.ANTHROPIC_API_KEY || !input.steps.length || userPrompt(input).length > MAX_PROMPT) return buildDraft(input);
  try {
    const { refused } = await take();
    if (refused) return buildDraft({ ...input, warnings: [...(input.warnings ?? []), refused] });
    return draftFromLlmSteps(input, await requestLlmSteps(input, "haiku"));
  } catch (error) {
    console.error("LLM import failed; using the rule-based importer", error);
    return buildDraft(input);
  }
}

/** Checked one by one, so leaving an aside out of the middle of a step doesn't read as rewriting it. */
const sentencesOf = (text: string) => text.replace(/\s+/g, " ").trim().split(/(?<=[.!?:)])\s+/);

const wordsOf = (text: string) => text.toLowerCase().match(/\p{L}+/gu) ?? [];

/** Preparation written into a name ("finely chopped onion"), which moves to the note when the name gets plainer. */
const PREP = /\b(?:(?:finely|thinly|coarsely|roughly|freshly)\s+)?(?:minced|chopped|diced|sliced|shredded|grated|crushed|cubed)\b/gi;

/** Takes the model's plain name for an ingredient, as long as every word of it comes from the recipe's own line. */
function renamed(ingredient: Ingredient, plain: string | undefined, line: string): Ingredient {
  const source = new Set(wordsOf(line));
  if (!plain || !wordsOf(plain).length || !wordsOf(plain).every((w) => source.has(w))) return ingredient;
  // Dried thyme is a different ingredient from thyme, not a preparation of it.
  const name = /^dried\b/i.test(ingredient.name) && !/\bdried\b/i.test(plain) ? `dried ${plain}` : plain;
  const token = guessToken(name);
  // "Better than bouillon chicken flavor" cut down to "chicken flavor" would be drawn as chicken.
  const poured = (shape: string) => shape === "grain" || shape === "liquid";
  if (poured(ingredient.token.shape) && !poured(token.shape)) return ingredient;
  const kept = new Set(wordsOf(name));
  const prep = (ingredient.name.match(PREP) ?? []).filter((words) => !wordsOf(words).every((w) => kept.has(w)));
  const note = [...prep, ingredient.note].filter(Boolean).join(", ");
  return { ...ingredient, name, ...(note && { note }), token };
}

export function draftFromLlmSteps(input: DraftInput, out: LlmSteps): RecipeDraft {
  const base = buildDraft(input);
  if (!out.steps.length) return base;
  const names = new Map(out.ingredients.map((i) => [i.id, i.name.trim()]));
  const ingredients = parseIngredients(input.ingredientLines).map(({ line, ingredient }) => renamed(ingredient, names.get(ingredient.id), line));
  const ids = new Set(ingredients.map((i) => i.id));
  const warnings = [...(input.warnings ?? [])];
  if (!ingredients.length) warnings.push("No ingredients were found.");
  const source = input.steps.map((s) => s.text).join(" ").replace(/\s+/g, " ");
  out.steps.forEach((s, n) => {
    if (!sentencesOf(s.text).every((sentence) => source.includes(sentence))) warnings.push(`Step ${n + 1} is not word for word from the recipe`);
  });
  const recipeText = [input.title, ...input.ingredientLines, ...input.steps.flatMap((s) => [s.name ?? "", s.text])].join(" ");
  const steps: Step[] = out.steps.map((s, n) => {
    const unknown = s.uses.filter((u) => !ids.has(u.ingredientId));
    if (unknown.length) warnings.push(`Step ${n + 1} named unknown ingredients: ${unknown.map((u) => u.ingredientId).join(", ")}`);
    const title = acceptTitle(s.title, recipeText);
    return {
      ...(title && { title }),
      text: s.text,
      technique: s.technique as Step["technique"],
      ...(s.heat && { heat: s.heat }),
      timers: s.timers,
      ...(s.cue && { cue: s.cue }),
      uses: s.uses.filter((u) => ids.has(u.ingredientId)).map((u) => (u.again ? { ingredientId: u.ingredientId, portion: 0 } : { ingredientId: u.ingredientId })),
      scene: { vessel: s.vessel, contents: [...new Set(s.contents)].filter((id) => ids.has(id)) },
    };
  });
  limitTimers(steps, warnings);
  const context = createStepContext();
  for (const step of steps) for (const use of step.uses) context.used.add(use.ingredientId);
  attachUnusedIngredients(steps, ingredients, context);
  noteRepeatedIngredients(ingredients, steps);
  return { ...base, ingredients, steps, warnings: [...warnings, ...context.warnings] };
}
