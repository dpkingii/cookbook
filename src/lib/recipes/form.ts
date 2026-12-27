import type { Difficulty, Heat, Recipe, Step, StepScene, StepTimer, StepUse, Technique, TokenShape } from "@/lib/recipe/types";
import type { RecipeInput } from "@/lib/db/recipes";

export type Token = { shape: TokenShape; color: string };

export interface IngredientForm {
  id: string;
  quantity: string;
  unit: string;
  name: string;
  note: string;
  token: Token;
  /** True once the person picked the token by hand, so renaming no longer re-guesses it. */
  tokenLocked: boolean;
}

export interface TimerForm {
  key: string;
  minutes: string;
  seconds: string;
  mode: "stay" | "background";
  label: string;
  /** The name "Guess from text" gave it, so the next guess can tell it from one the person typed. */
  guessedLabel?: string;
  /** What it was when the recipe was opened. */
  saved?: StepTimer;
}

export interface StepForm {
  key: string;
  title: string;
  text: string;
  technique: Technique;
  heat: Heat | "";
  timers: TimerForm[];
  cue: string;
  uses: StepUse[];
  scene?: StepScene;
}

export interface FormState {
  title: string;
  description: string;
  cuisine: string;
  difficulty: Difficulty;
  servings: string;
  prepMinutes: string;
  cookMinutes: string;
  isPublic: boolean;
  source?: { name: string; url: string };
  ingredients: IngredientForm[];
  steps: StepForm[];
}

/** Random, because a draft kept on the device brings its keys back after a reload. */
export const nextKey = () => `k${Math.random().toString(36).slice(2, 12)}`;

export function parseQuantity(text: string): number | null {
  const s = text.trim();
  if (!s) return null;
  const mixed = s.match(/^(?:(\d+)\s+)?(\d+)\/(\d+)$/);
  if (mixed) {
    const denominator = Number(mixed[3]);
    return denominator === 0 ? NaN : Number(mixed[1] ?? 0) + Number(mixed[2]) / denominator;
  }
  return /^\d+(?:\.\d+)?$/.test(s) ? Number(s) : NaN;
}

export function formatQuantity(q: number | null): string {
  return q === null ? "" : String(Math.round(q * 1000) / 1000);
}

export function blankIngredient(): IngredientForm {
  return {
    id: `ing-${nextKey()}`,
    quantity: "",
    unit: "",
    name: "",
    note: "",
    token: { shape: "round", color: "#c9bfae" },
    tokenLocked: false,
  };
}

export function blankTimer(): TimerForm {
  return { key: nextKey(), minutes: "", seconds: "", mode: "stay", label: "" };
}

export function timerToForm(timer: StepTimer): TimerForm {
  return {
    key: nextKey(),
    minutes: String(Math.floor(timer.seconds / 60)),
    seconds: String(timer.seconds % 60),
    mode: timer.mode,
    label: timer.label,
    saved: timer,
  };
}

export function blankStep(): StepForm {
  return {
    key: nextKey(),
    title: "",
    text: "",
    technique: "chop",
    heat: "",
    timers: [],
    cue: "",
    uses: [],
  };
}

export function emptyForm(): FormState {
  return {
    title: "",
    description: "",
    cuisine: "",
    difficulty: "easy",
    servings: "2",
    prepMinutes: "",
    cookMinutes: "",
    isPublic: false,
    ingredients: [],
    steps: [],
  };
}

type Source = Omit<Recipe, "id"> & { isPublic?: boolean };

export function draftToForm(recipe: Source): FormState {
  return {
    title: recipe.title,
    description: recipe.description,
    cuisine: recipe.cuisine,
    difficulty: recipe.difficulty,
    servings: recipe.servings === null ? "" : String(recipe.servings),
    prepMinutes: String(recipe.prepMinutes),
    cookMinutes: String(recipe.cookMinutes),
    isPublic: recipe.isPublic ?? false,
    source: recipe.source,
    ingredients: recipe.ingredients.map((ing) => ({
      id: ing.id,
      quantity: formatQuantity(ing.quantity),
      unit: ing.unit ?? "",
      name: ing.name,
      note: ing.note ?? "",
      token: { ...ing.token },
      tokenLocked: true,
    })),
    steps: recipe.steps.map((step) => ({
      key: nextKey(),
      title: step.title ?? "",
      text: step.text,
      technique: step.technique,
      heat: step.heat ?? "",
      timers: step.timers.map(timerToForm),
      cue: step.cue ?? "",
      uses: step.uses.map((use) => ({ ...use })),
      scene: step.scene,
    })),
  };
}

export function isBlankIngredient(ing: IngredientForm): boolean {
  return !ing.name.trim() && !ing.quantity.trim() && !ing.unit.trim() && !ing.note.trim();
}

export function isBlankStep(step: StepForm): boolean {
  return !step.title.trim() && !step.text.trim() && !step.cue.trim() && step.timers.length === 0 && step.uses.length === 0;
}

export function timerSecondsOf(timer: TimerForm): number {
  return (Number(timer.minutes) || 0) * 60 + (Number(timer.seconds) || 0);
}

function toStep(step: StepForm, ids: Set<string>): Step {
  return {
    title: step.title.trim() || undefined,
    text: step.text,
    technique: step.technique,
    heat: step.heat || undefined,
    timers: step.timers
      .map((timer) => ({ seconds: timerSecondsOf(timer), mode: timer.mode, label: timer.label.trim() }))
      .filter((timer) => timer.seconds > 0),
    cue: step.cue.trim() || undefined,
    uses: step.uses.filter((use) => ids.has(use.ingredientId)).map((use) => ({ ...use })),
    scene: step.scene && { ...step.scene, contents: step.scene.contents.filter((id) => ids.has(id)) },
  };
}

function toIngredients(form: FormState) {
  return form.ingredients
    .filter((ing) => !isBlankIngredient(ing))
    .map((ing) => ({
      id: ing.id,
      name: ing.name.trim(),
      quantity: parseQuantity(ing.quantity) ?? null,
      unit: ing.unit.trim() || null,
      note: ing.note.trim() || undefined,
      token: { ...ing.token },
    }));
}

export function formToInput(form: FormState): RecipeInput {
  const ingredients = toIngredients(form);
  const ids = new Set(ingredients.map((ing) => ing.id));
  return {
    title: form.title.trim(),
    description: form.description.trim(),
    cuisine: form.cuisine.trim(),
    difficulty: form.difficulty,
    servings: form.servings.trim() ? Number(form.servings) : null,
    prepMinutes: Number(form.prepMinutes || 0),
    cookMinutes: Number(form.cookMinutes || 0),
    source: form.source,
    isPublic: form.isPublic,
    ingredients,
    steps: form.steps.map((step) => toStep(step, ids)),
  };
}

export function formToRecipe(form: FormState): Recipe {
  const ingredients = toIngredients(form).map((ing) => ({
    ...ing,
    quantity: Number.isNaN(ing.quantity) ? null : ing.quantity,
  }));
  const ids = new Set(ingredients.map((ing) => ing.id));
  return {
    id: "preview",
    title: form.title,
    description: form.description,
    cuisine: form.cuisine,
    difficulty: form.difficulty,
    servings: Number(form.servings) || null,
    prepMinutes: 0,
    cookMinutes: 0,
    ingredients,
    steps: form.steps.map((step) => toStep(step, ids)),
  };
}

export function editableOf(recipe: Recipe & { isPublic?: boolean }): Source {
  return {
    title: recipe.title,
    description: recipe.description,
    cuisine: recipe.cuisine,
    difficulty: recipe.difficulty,
    servings: recipe.servings,
    prepMinutes: recipe.prepMinutes,
    cookMinutes: recipe.cookMinutes,
    source: recipe.source,
    isPublic: recipe.isPublic,
    ingredients: recipe.ingredients,
    steps: recipe.steps,
  };
}

export type { Source as EditableRecipe };
