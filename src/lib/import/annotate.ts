import type { Recipe, StepTimer } from "@/lib/recipe/types";

const MAX_TITLE = 40;
const SMALL_WORDS = new Set(["a", "an", "the", "and", "with", "in", "to", "of", "for", "until", "on"]);

const wordsOf = (text: string) =>
  text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/['’]s\b/g, "").match(/[\p{L}\p{N}]+/gu) ?? [];

/** Not real English stems: both sides go through it, so it only has to treat the forms of a word alike. */
function stem(word: string): string {
  return word
    .replace(/(?<=..)(?:ies|ied)$/, "y")
    .replace(/(?<=...)(?:ing|ed)$|(?<=..)(?:es|s)$/, "")
    .replace(/(.)\1$/, "$1")
    .replace(/(?<=..)e$/, "")
    .replace(/(?<=..)y$/, "i");
}

export function acceptTitle(title: string, recipeText: string): string | undefined {
  const out = title.trim().replace(/[\s.]+$/, "");
  if (!out || out.length > MAX_TITLE) return undefined;
  const known = new Set(wordsOf(recipeText).map(stem));
  return wordsOf(out).every((w) => SMALL_WORDS.has(w) || known.has(stem(w))) ? out : undefined;
}

/** Adds a model's titles and timers to a saved recipe without touching anything else in it. */
export function applyAnnotations(recipe: Recipe, answer: { steps: { title: string; timers: StepTimer[] }[] }): Recipe {
  if (answer.steps.length !== recipe.steps.length) {
    throw new Error(`"${recipe.title}" has ${recipe.steps.length} steps but the answer has ${answer.steps.length}`);
  }
  const recipeText = [recipe.title, ...recipe.ingredients.map((i) => i.name), ...recipe.steps.map((s) => s.text)].join(" ");
  const steps = recipe.steps.map((step, i) => {
    const title = acceptTitle(answer.steps[i].title, recipeText);
    const timers = answer.steps[i].timers.filter((t) => t.seconds > 0);
    return { ...step, ...(title && { title }), ...(timers.length && { timers }) };
  });
  return { ...recipe, steps };
}
