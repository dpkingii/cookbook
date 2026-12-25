import { describe, expect, it } from "vitest";
import { replay, summary, type PlayerEvent } from "@/lib/player";
import { normalizeRecipe } from "./legacy";

const T0 = 1_700_000_000_000;

const details = {
  id: "eggs",
  title: "Boiled eggs",
  description: "",
  cuisine: "Other",
  difficulty: "easy",
  servings: null,
  prepMinutes: 0,
  cookMinutes: 8,
  ingredients: [{ id: "eggs", name: "eggs", quantity: 2, unit: null, token: { shape: "round", color: "#eee" } }],
};
const boil = { text: "Boil the eggs.", technique: "boil", heat: "high", uses: [{ ingredientId: "eggs" }] };
const eat = { text: "Peel and eat.", technique: "plate", uses: [] };
const eggTimer = { seconds: 480, mode: "background", label: "Eggs" };

describe("normalizeRecipe", () => {
  it("reads a step's single timer as a list of one", () => {
    const { steps } = normalizeRecipe({ ...details, steps: [{ ...boil, timer: eggTimer }] });
    expect(steps).toEqual([{ ...boil, timers: [eggTimer] }]);
    expect(steps[0]).not.toHaveProperty("timer");
  });

  it("gives a step without a timer an empty list", () => {
    expect(normalizeRecipe({ ...details, steps: [eat] }).steps).toEqual([{ ...eat, timers: [] }]);
  });

  it("keeps a new snapshot as it is", () => {
    const recipe = { ...details, steps: [{ ...boil, title: "Boil the eggs", timers: [eggTimer, { ...eggTimer, label: "Ice bath" }] }] };
    expect(normalizeRecipe(recipe)).toEqual(recipe);
  });
});

describe("a cook stored before steps had lists of timers", () => {
  const snapshot = { ...details, steps: [{ ...boil, timer: eggTimer }, eat] };
  const events = [
    { id: "e1", at: T0, type: "session_started" },
    { id: "e2", at: T0 + 1000, type: "cooking_started" },
    { id: "e3", at: T0 + 2000, type: "timer_started", timerId: "t1", stepIndex: 0, endsAt: T0 + 482_000, seconds: 480, label: "Eggs", mode: "background" },
    { id: "e4", at: T0 + 3000, type: "step_completed", stepIndex: 0 },
    { id: "e5", at: T0 + 3000, type: "step_entered", stepIndex: 1 },
    { id: "e6", at: T0 + 10_000, type: "session_paused" },
    { id: "e7", at: T0 + 20_000, type: "session_resumed" },
    { id: "e8", at: T0 + 492_000, type: "timer_finished", timerId: "t1" },
    { id: "e9", at: T0 + 495_000, type: "timer_acknowledged", timerId: "t1" },
    { id: "e10", at: T0 + 500_000, type: "session_finished", rating: 4 },
  ] as PlayerEvent[];

  it("replays to the same state", () => {
    expect(replay(normalizeRecipe(snapshot), events)).toEqual({
      stepCount: 2,
      ingredientIds: ["eggs"],
      phase: "finished",
      currentStep: 1,
      completed: [0],
      checked: [],
      timers: [
        {
          id: "t1",
          stepIndex: 0,
          label: "Eggs",
          mode: "background",
          seconds: 480,
          startedAt: T0 + 2000,
          endsAt: T0 + 492_000,
          pausedAt: null,
          status: "done",
        },
      ],
      startedAt: T0,
      cookingStartedAt: T0 + 1000,
      finishedAt: T0 + 500_000,
      paused: false,
      pausedAt: null,
      pausedMs: 10_000,
      rating: 4,
      note: null,
      applied: Object.fromEntries(events.map((e) => [e.id, true])),
    });
  });

  it("still counts the old timer when judging whether the cook was real", () => {
    const recipe = normalizeRecipe(snapshot);
    expect(summary(replay(recipe, events), recipe)).toEqual({
      durationSeconds: 490,
      techniques: ["boil"],
      completedSteps: 1,
      totalSteps: 2,
      plausible: true,
    });
    const rushed = events.slice(0, 2).concat({ id: "e11", at: T0 + 60_000, type: "session_finished" });
    expect(summary(replay(recipe, rushed), recipe).plausible).toBe(false);
  });
});
