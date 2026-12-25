import { runnableTimers, type Recipe, type StepTimer } from "@/lib/recipe/types";

const MAX_TITLE = 40;
const SMALL_WORDS = new Set(["a", "an", "the", "and", "with", "in", "to", "of", "for", "until", "on"]);

const wordsOf = (text: string) =>
  text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/['’]s\b/g, "").match(/[\p{L}\p{N}]+/gu) ?? [];

/** Every word this one could be a form of. Two words match when these overlap, so a wrong guess like "leave" from "leaves" costs nothing. */
function bases(word: string): string[] {
  const out = [word];
  const cut = (n: number) => word.slice(0, -n);
  if (/ie[sd]$/.test(word)) out.push(`${cut(3)}y`, `${cut(3)}i`);
  if (/ves$/.test(word)) out.push(`${cut(3)}f`, `${cut(3)}fe`);
  if (/(?:o|ch|sh|x|ss)es$/.test(word)) out.push(cut(2));
  if (word.length > 2 && /[^s]s$/.test(word)) out.push(cut(1));
  const stem = /^[^aeiouy]*eed$/.test(word) ? undefined : /^(.*[aeiouy].*?)(?:ing|ed)$/.exec(word)?.[1];
  if (stem && stem.length > 1) {
    // One short syllable would have doubled its last letter ("chopped"), so otherwise it lost an e ("iced").
    if (/^[^aeiou]*[aeiou][^aeiouwxy]$/.test(stem)) out.push(`${stem}e`);
    else out.push(stem, `${stem}e`);
    if (/(.)\1$/.test(stem)) out.push(stem.slice(0, -1));
  }
  return out;
}

export function acceptTitle(title: string, recipeText: string): string | undefined {
  const out = title.trim().replace(/[\s.]+$/, "");
  if (!out || out.length > MAX_TITLE) return undefined;
  const known = new Set(wordsOf(recipeText).flatMap(bases));
  return wordsOf(out).every((w) => SMALL_WORDS.has(w) || bases(w).some((b) => known.has(b))) ? out : undefined;
}

/** The saved timers plus the answer's new waits, or the saved ones alone unless the answer has every one of them and more. */
function addWaits(saved: StepTimer[], answer: StepTimer[]): StepTimer[] {
  const left = [...saved];
  const merged = answer.map((timer) => {
    const at = left.findIndex((t) => t.seconds === timer.seconds);
    return at < 0 ? timer : left.splice(at, 1)[0];
  });
  return !left.length && merged.length > saved.length ? merged : saved;
}

/** Adds a model's titles and timers to a saved recipe without touching anything else in it. */
export function applyAnnotations(recipe: Recipe, answer: { steps: { title: string; timers: StepTimer[] }[] }): Recipe {
  if (answer.steps.length !== recipe.steps.length) {
    throw new Error(`"${recipe.title}" has ${recipe.steps.length} steps but the answer has ${answer.steps.length}`);
  }
  const recipeText = [recipe.title, ...recipe.ingredients.map((i) => i.name), ...recipe.steps.map((s) => s.text)].join(" ");
  const steps = recipe.steps.map((step, i) => {
    const title = acceptTitle(answer.steps[i].title, recipeText);
    const timers = runnableTimers(answer.steps[i].timers);
    return { ...step, ...(title && { title }), timers: addWaits(step.timers, timers) };
  });
  return { ...recipe, steps };
}
