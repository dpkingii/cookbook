import type { Recipe, Step, StepTimer } from "./types";

type StoredStep = Omit<Step, "timers"> & { timers?: StepTimer[]; timer?: StepTimer };

/** Reads a recipe saved with a cook. Older ones hold a single `timer` per step. */
export function normalizeRecipe(stored: unknown): Recipe {
  const recipe = stored as Omit<Recipe, "steps"> & { steps: StoredStep[] };
  return {
    ...recipe,
    steps: recipe.steps.map(({ timer, ...step }) => ({ ...step, timers: step.timers ?? (timer ? [timer] : []) })),
  };
}
