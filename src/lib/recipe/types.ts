import { TECHNIQUE_NOTES } from "./technique-notes";

export const STATIONS = ["board", "bowl", "pan", "pot", "oven", "rest"] as const;
export type Station = (typeof STATIONS)[number];

export const TECHNIQUE_STATION = {
  chop: "board",
  mince: "board",
  slice: "board",
  season: "board",
  whisk: "bowl",
  fold: "bowl",
  knead: "bowl",
  marinate: "bowl",
  saute: "pan",
  sear: "pan",
  fry: "pan",
  boil: "pot",
  simmer: "pot",
  drain: "pot",
  roast: "oven",
  bake: "oven",
  broil: "oven",
  rest: "rest",
  chill: "rest",
  plate: "rest",
} as const satisfies Record<string, Station>;

export type Technique = keyof typeof TECHNIQUE_STATION;
export const TECHNIQUES = Object.keys(TECHNIQUE_STATION) as Technique[];

/**
 * A physical thing on the counter. It differs from a station because one technique happens in many of them: onions are
 * sautéed in a skillet or in the soup pot. "none" is a step with nothing to look at, such as heating the oven.
 */
export const VESSELS = ["board", "bowl", "microwave", "cooker", "pan", "pot", "tray", "oven", "plate", "none"] as const;
export type Vessel = (typeof VESSELS)[number];

/** What the step's picture shows. */
export interface StepScene {
  vessel: Vessel;
  /** Ids of every ingredient in the vessel while the step happens, including those from earlier steps. */
  contents: string[];
}

export type Heat = "low" | "medium" | "high";
export type Difficulty = "easy" | "medium" | "hard";

export type TokenShape =
  | "round"
  | "bulb"
  | "leaf"
  | "long"
  | "strand"
  | "cube"
  | "liquid"
  | "grain"
  | "wedge";

export interface Ingredient {
  id: string;
  name: string;
  quantity: number | null;
  unit: string | null;
  note?: string;
  token: { shape: TokenShape; color: string };
}

export interface StepTimer {
  seconds: number;
  /** stay: wait on this step. background: runs in the dock while you move on. */
  mode: "stay" | "background";
  label: string;
}

/** A saved cook can hold no more than this, so nothing may offer a longer one. */
export const MAX_TIMER_SECONDS = 86_400;
export const MAX_TIMER_NAME = 200;

/** The timers a cook can run. One for days is left out: no page stays open that long. */
export const runnableTimers = (timers: readonly StepTimer[]): StepTimer[] =>
  timers.filter((t) => t.seconds > 0 && t.seconds <= MAX_TIMER_SECONDS).map((t) => ({ ...t, label: t.label.slice(0, MAX_TIMER_NAME) }));

/** The recipe as it is cooked. The cooking screen and the saved cook must both use this, since events name a timer by its position. */
export const cookable = <R extends { steps: Step[] }>(recipe: R): R => ({
  ...recipe,
  steps: recipe.steps.map((step) => ({ ...step, timers: runnableTimers(step.timers) })),
});

export const tooLong = (timer: StepTimer) => timer.seconds > MAX_TIMER_SECONDS || timer.label.length > MAX_TIMER_NAME;

/** Takes `timer` out of `saved` if it is there unchanged, so a timer from before the limits can stay but not be copied. */
export function takeSaved(saved: StepTimer[], timer: StepTimer): boolean {
  const at = saved.findIndex((t) => t.seconds === timer.seconds && t.mode === timer.mode && t.label.trim() === timer.label.trim());
  if (at >= 0) saved.splice(at, 1);
  return at >= 0;
}

export interface StepUse {
  ingredientId: string;
  /** Portion of the ingredient line used here, 0–1. Defaults to 1. */
  portion?: number;
  note?: string;
}

export interface Step {
  title?: string;
  text: string;
  technique: Technique;
  heat?: Heat;
  timers: StepTimer[];
  cue?: string;
  uses: StepUse[];
  /** Absent on recipes typed by hand: the stage then guesses it from the techniques. */
  scene?: StepScene;
}

export interface Recipe {
  id: string;
  title: string;
  description: string;
  cuisine: string;
  difficulty: Difficulty;
  /** Null when the source never said how many it serves: then it scales by a multiplier instead. */
  servings: number | null;
  prepMinutes: number;
  cookMinutes: number;
  source?: { name: string; url: string };
  ingredients: Ingredient[];
  steps: Step[];
}

export function stationOf(step: Step): Station {
  return TECHNIQUE_STATION[step.technique];
}

export function titleOf(step: Step): string {
  const onlyTimer = step.timers.length === 1 ? step.timers[0].label : "";
  return step.title || onlyTimer || TECHNIQUE_NOTES[step.technique].name;
}

export function totalTimerSeconds(step: Step): number {
  return step.timers.reduce((sum, timer) => sum + timer.seconds, 0);
}
