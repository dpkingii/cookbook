import { totalTimerSeconds, type Recipe, type Technique } from "@/lib/recipe/types";
import { isActive, type PlayerState, type Timer } from "./reducer";

const PLAUSIBLE_FRACTION = 0.25;

export function remainingMs(timer: Timer, now: number): number {
  if (timer.status !== "running") return 0;
  return Math.max(0, timer.endsAt - (timer.pausedAt ?? now));
}

/** The latest of each of the step's timers, by timer index; null for one never started below a started one. */
export function timersForStep(state: PlayerState, stepIndex: number): (Timer | null)[] {
  const latest: (Timer | null)[] = [];
  for (const t of state.timers) {
    if (t.stepIndex !== stepIndex) continue;
    const i = t.timerIndex ?? 0;
    while (latest.length < i) latest.push(null);
    latest[i] = t;
  }
  return latest;
}

export interface StepTimerRow {
  index: number;
  label: string;
  seconds: number;
  timer: Timer | null;
}

export const timerName = (timer: { label: string }) => timer.label || "Timer";

/** The current step's timers in the recipe's order, then any still active that an edited recipe no longer lists. */
export function stepTimerRows(state: PlayerState, recipe: Recipe): StepTimerRow[] {
  const planned = recipe.steps[state.currentStep].timers;
  const started = timersForStep(state, state.currentStep);
  const rows: StepTimerRow[] = [];
  for (let index = 0; index < Math.max(planned.length, started.length); index++) {
    const timer = started[index] ?? null;
    const shown = timer && isActive(timer) ? timer : planned[index];
    if (shown) rows.push({ index, label: timerName(shown), seconds: shown.seconds, timer });
  }
  return rows;
}

/** Running and finished timers, the finished ones first and then the soonest. */
export function activeTimers(state: PlayerState): Timer[] {
  return state.timers
    .filter(isActive)
    .sort((a, b) => Number(b.status === "ringing") - Number(a.status === "ringing") || a.endsAt - b.endsAt);
}

export function otherTimers(state: PlayerState): Timer[] {
  return activeTimers(state).filter((t) => t.stepIndex !== state.currentStep);
}

export function ringingTimers(state: PlayerState): Timer[] {
  return state.timers.filter((t) => t.status === "ringing");
}

export function hasUnfinishedStayTimer(state: PlayerState): boolean {
  return state.timers.some((t) => t.stepIndex === state.currentStep && t.mode === "stay" && t.status === "running");
}

export function stepProgress(state: PlayerState, recipe: Recipe, now: number): number | null {
  if (!recipe.steps[state.currentStep]?.timers.length) return null;
  const timers = state.timers.filter((t) => t.stepIndex === state.currentStep);
  const [t] = timers.filter((t) => t.status === "running").sort((a, b) => b.endsAt - a.endsAt);
  if (!t) return timers.some((t) => t.status !== "cancelled") ? 1 : null;
  return Math.min(1, Math.max(0, 1 - remainingMs(t, now) / (t.seconds * 1000)));
}

export function elapsedMs(state: PlayerState, now: number): number {
  if (state.startedAt === null) return 0;
  const end = state.finishedAt ?? state.pausedAt ?? now;
  return Math.max(0, end - state.startedAt - state.pausedMs);
}

export interface SessionSummary {
  durationSeconds: number;
  techniques: Technique[];
  completedSteps: number;
  totalSteps: number;
  plausible: boolean;
}

export function summary(state: PlayerState, recipe: Recipe): SessionSummary {
  const finished = state.finishedAt !== null;
  const duration = finished ? elapsedMs(state, state.finishedAt!) : 0;
  const timerMs = recipe.steps.reduce((sum, s) => sum + totalTimerSeconds(s), 0) * 1000;
  const techniques = [...new Set(state.completed.map((i) => recipe.steps[i]?.technique).filter((t) => t !== undefined))];
  return {
    durationSeconds: Math.round(duration / 1000),
    techniques,
    completedSteps: state.completed.length,
    totalSteps: recipe.steps.length,
    plausible: finished && duration >= PLAUSIBLE_FRACTION * timerMs,
  };
}
