import { describe, expect, it } from "vitest";
import { DEMO_RECIPE } from "@/lib/recipe/demo";
import type { Recipe } from "@/lib/recipe/types";
import { acknowledgeTimer, addTimer, beginCooking, cancelTimer, finish, goTo, next, pause, resume, start, startStepTimer, tick } from "./commands";
import type { CommandContext } from "./commands";
import type { PlayerEvent } from "./events";
import { initialState, reduce } from "./reducer";
import type { Timer } from "./reducer";
import {
  elapsedMs,
  hasUnfinishedStayTimer,
  otherTimers,
  remainingMs,
  ringingTimers,
  stepProgress,
  stepTimerRows,
  summary,
  timersForStep,
} from "./selectors";
import { sequentialIds } from "./testing";

const T0 = 1_700_000_000_000;

function cook(recipe: Recipe = DEMO_RECIPE) {
  const makeId = sequentialIds();
  let state = initialState(recipe);
  let now = T0;
  const api = {
    get state() {
      return state;
    },
    get now() {
      return now;
    },
    at(ms: number) {
      now = T0 + ms;
      return api;
    },
    run(command: (ctx: CommandContext) => PlayerEvent[]) {
      state = reduce(state, command({ state, recipe, now, makeId }));
      return api;
    },
    tick() {
      state = reduce(state, tick(state, now, makeId));
      return api;
    },
  };
  return api.run(start).run(beginCooking);
}

const timer = (over: Partial<Timer>): Timer => ({
  id: "t",
  stepIndex: 0,
  label: "x",
  mode: "background",
  seconds: 60,
  startedAt: T0,
  endsAt: T0 + 60_000,
  pausedAt: null,
  status: "running",
  ...over,
});

describe("remainingMs", () => {
  it("counts down to zero from the absolute end time", () => {
    expect(remainingMs(timer({}), T0)).toBe(60_000);
    expect(remainingMs(timer({}), T0 + 45_500)).toBe(14_500);
    expect(remainingMs(timer({}), T0 + 90_000)).toBe(0);
  });

  it("is frozen while paused", () => {
    const t = timer({ pausedAt: T0 + 20_000 });
    expect(remainingMs(t, T0 + 20_000)).toBe(40_000);
    expect(remainingMs(t, T0 + 500_000)).toBe(40_000);
  });

  it("is zero for ringing, done and cancelled timers", () => {
    for (const status of ["ringing", "done", "cancelled"] as const) {
      expect(remainingMs(timer({ status }), T0)).toBe(0);
    }
  });

  it("is measured from the stored end, not from when the timer was started", () => {
    const s = cook().at(1000).run(startStepTimer);
    expect(remainingMs(s.state.timers[0], T0 + 301_000)).toBe(180_000);
  });
});

describe("otherTimers", () => {
  it("lists running or ringing timers from other steps, soonest first", () => {
    const s = cook().run(startStepTimer);
    expect(otherTimers(s.state)).toEqual([]);
    s.run((c) => goTo(c, 5)).run(startStepTimer);
    expect(otherTimers(s.state).map((t) => t.label)).toEqual(["Water to a boil"]);
    s.run((c) => goTo(c, 6)).at(10_000).run(startStepTimer);
    s.run((c) => goTo(c, 7));
    expect(otherTimers(s.state).map((t) => t.label)).toEqual(["Water to a boil", "Spaghetti", "Sauce simmering"]);
  });

  it("keeps ringing timers until acknowledged and drops cancelled ones", () => {
    const s = cook().run(startStepTimer).run((c) => goTo(c, 5)).run(startStepTimer).run((c) => goTo(c, 7));
    s.at(480_000).tick();
    expect(otherTimers(s.state).map((t) => [t.label, t.status])).toEqual([
      ["Water to a boil", "ringing"],
      ["Sauce simmering", "running"],
    ]);
    const sauce = s.state.timers[1].id;
    s.run((c) => cancelTimer(c, sauce));
    expect(otherTimers(s.state).map((t) => t.label)).toEqual(["Water to a boil"]);
  });

  it("puts ringing timers first, then the soonest to end", () => {
    const timers = [
      timer({ id: "late", stepIndex: 1, endsAt: T0 + 90_000 }),
      timer({ id: "soon", stepIndex: 2, endsAt: T0 + 10_000 }),
      timer({ id: "rang", stepIndex: null, endsAt: T0 + 50_000, status: "ringing" }),
      timer({ id: "done", stepIndex: 1, status: "done" }),
      timer({ id: "here", stepIndex: 0 }),
    ];
    expect(otherTimers({ ...cook().state, timers }).map((t) => t.id)).toEqual(["rang", "soon", "late"]);
  });
});

const [boilStep, ...laterSteps] = DEMO_RECIPE.steps;
const TWO: Recipe = {
  ...DEMO_RECIPE,
  steps: [{ ...boilStep, timers: [...boilStep.timers, { seconds: 1000, mode: "stay", label: "More" }] }, ...laterSteps],
};

describe("several timers on one step", () => {
  it("runs both together, and neither can be started twice", () => {
    const s = cook(TWO).run(startStepTimer).run((c) => startStepTimer(c, 1));
    s.run(startStepTimer).run((c) => startStepTimer(c, 1));
    expect(s.state.timers.map((t) => [t.timerIndex, t.status])).toEqual([
      [0, "running"],
      [1, "running"],
    ]);
    s.at(480_000).tick().run(startStepTimer);
    expect(s.state.timers).toHaveLength(2);
  });

  it("lists the latest timer for each index, with gaps as null", () => {
    const s = cook(TWO);
    expect(timersForStep(s.state, 0)).toEqual([]);
    s.run((c) => startStepTimer(c, 1));
    expect(timersForStep(s.state, 0).map((t) => t?.label ?? null)).toEqual([null, "More"]);
    const first = s.state.timers[0].id;
    s.run((c) => cancelTimer(c, first)).run((c) => startStepTimer(c, 1)).run(startStepTimer);
    expect(timersForStep(s.state, 0).map((t) => t!.id)).toEqual(s.state.timers.slice(1).map((t) => t.id).reverse());
  });

  it("shows the progress of the running timer that ends last, then of a finished one", () => {
    const s = cook(TWO).run((c) => startStepTimer(c, 1)).run(startStepTimer);
    expect(stepProgress(s.state, TWO, T0 + 500_000)).toBe(0.5);
    const long = s.state.timers[0].id;
    s.run((c) => cancelTimer(c, long));
    expect(stepProgress(s.state, TWO, T0 + 240_000)).toBe(0.5);
    s.at(480_000).tick();
    expect(stepProgress(s.state, TWO, T0 + 480_000)).toBe(1);
    s.run((c) => startStepTimer(c, 1));
    expect(stepProgress(s.state, TWO, T0 + 980_000)).toBe(0.5);
    const again = s.state.timers.at(-1)!.id;
    s.run((c) => cancelTimer(c, again));
    expect(stepProgress(s.state, TWO, T0 + 980_000)).toBe(1);
  });

  it("waits for any running stay timer of the step", () => {
    const s = cook(TWO).run((c) => startStepTimer(c, 1)).run(startStepTimer);
    expect(hasUnfinishedStayTimer(s.state)).toBe(true);
    s.at(1_000_000).tick();
    expect(hasUnfinishedStayTimer(s.state)).toBe(false);
  });

  it("shifts three running timers by the same pause", () => {
    const s = cook(TWO).run(startStepTimer).run((c) => startStepTimer(c, 1)).run((c) => addTimer(c, 90));
    const ends = s.state.timers.map((t) => t.endsAt);
    s.at(10_000).run(pause).at(40_000).run(resume);
    expect(s.state.timers.map((t) => t.endsAt)).toEqual(ends.map((end) => end + 30_000));
  });

  it("rings two that finish in one tick and acknowledges them one at a time", () => {
    const s = cook(TWO).run(startStepTimer).run((c) => addTimer(c, 480)).at(480_000).tick();
    expect(s.state.timers.map((t) => t.status)).toEqual(["ringing", "ringing"]);
    const [first, second] = s.state.timers.map((t) => t.id);
    s.run((c) => acknowledgeTimer(c, first));
    expect(s.state.timers.map((t) => t.status)).toEqual(["done", "ringing"]);
    s.run((c) => acknowledgeTimer(c, second));
    expect(s.state.timers.map((t) => t.status)).toEqual(["done", "done"]);
  });
});

describe("a timer the cook added", () => {
  it("belongs to no step, runs, rings and is acknowledged", () => {
    const s = cook().at(1000).run((c) => addTimer(c, 90));
    expect(s.state.timers[0]).toMatchObject({ stepIndex: null, label: "Timer", mode: "background", seconds: 90, endsAt: T0 + 91_000, status: "running" });
    s.at(91_000).tick();
    expect(ringingTimers(s.state)).toHaveLength(1);
    const id = s.state.timers[0].id;
    s.run((c) => acknowledgeTimer(c, id));
    expect(s.state.timers[0].status).toBe("done");
  });

  it("takes a label, sits beside others and can be cancelled", () => {
    const s = cook().run((c) => addTimer(c, 90, "Rice")).run((c) => addTimer(c, 90));
    expect(s.state.timers.map((t) => [t.label, t.status])).toEqual([
      ["Rice", "running"],
      ["Timer", "running"],
    ]);
    const id = s.state.timers[0].id;
    s.run((c) => cancelTimer(c, id));
    expect(s.state.timers[0].status).toBe("cancelled");
  });

  it("is refused without a duration", () => {
    const s = cook();
    expect(addTimer({ state: s.state, recipe: DEMO_RECIPE, now: T0, makeId: sequentialIds() }, 0)).toEqual([]);
  });

  it("stays in otherTimers whichever step is current, and leaves the step's own selectors alone", () => {
    const s = cook().run((c) => addTimer(c, 90));
    DEMO_RECIPE.steps.forEach((_, i) => {
      s.run((c) => goTo(c, i));
      expect(otherTimers(s.state).map((t) => t.stepIndex)).toEqual([null]);
      expect(timersForStep(s.state, i)).toEqual([]);
      expect(stepProgress(s.state, DEMO_RECIPE, T0)).toBeNull();
      expect(hasUnfinishedStayTimer(s.state)).toBe(false);
    });
  });
});

describe("stepTimerRows", () => {
  const withTimers = (timers: Recipe["steps"][number]["timers"]): Recipe => ({
    ...DEMO_RECIPE,
    steps: [{ ...DEMO_RECIPE.steps[0], timers }, ...DEMO_RECIPE.steps.slice(1)],
  });
  const [A, B, C] = ["A", "B", "C"].map((label, i) => ({ label, seconds: 60 * (i + 1), mode: "background" as const }));

  it("keeps the recipe's order whatever is running", () => {
    const recipe = withTimers([A, B, C]);
    const s = cook(recipe).run((c) => startStepTimer(c, 2));
    expect(stepTimerRows(s.state, recipe).map((r) => [r.label, r.timer?.status])).toEqual([
      ["A", undefined],
      ["B", undefined],
      ["C", "running"],
    ]);
  });

  it("still shows a running or finished timer the recipe no longer has", () => {
    const s = cook(withTimers([A, B, C])).run((c) => startStepTimer(c, 1)).run((c) => startStepTimer(c, 2)).at(120_000).tick();
    const edited = withTimers([A]);
    expect(stepTimerRows(s.state, edited).map((r) => [r.label, r.seconds, r.timer?.status])).toEqual([
      ["A", 60, undefined],
      ["B", 120, "ringing"],
      ["C", 180, "running"],
    ]);
    s.run((c) => acknowledgeTimer(c, s.state.timers[0].id));
    expect(stepTimerRows(s.state, edited).map((r) => r.label)).toEqual(["A", "C"]);
  });

  it("names an active timer by what was started, and a nameless one Timer", () => {
    const s = cook(withTimers([A])).run(startStepTimer);
    expect(stepTimerRows(s.state, withTimers([B]))[0]).toMatchObject({ label: "A", seconds: 60 });
    expect(stepTimerRows(cook().state, withTimers([{ ...A, label: "" }]))[0].label).toBe("Timer");
  });
});

describe("ringingTimers", () => {
  it("finds ringing timers anywhere", () => {
    const s = cook().run(startStepTimer);
    s.at(480_000).tick();
    expect(ringingTimers(s.state).map((t) => t.stepIndex)).toEqual([0]);
  });
});

describe("stepProgress", () => {
  it("is null when the current step has no timer or it has not started", () => {
    const s = cook();
    expect(stepProgress(s.state, DEMO_RECIPE, T0)).toBeNull();
    s.run(next);
    expect(stepProgress(s.state, DEMO_RECIPE, T0)).toBeNull();
  });

  it("runs from 0 to 1 over the timer and stays at 1 once finished", () => {
    const s = cook().run(startStepTimer);
    expect(stepProgress(s.state, DEMO_RECIPE, T0)).toBe(0);
    expect(stepProgress(s.state, DEMO_RECIPE, T0 + 120_000)).toBe(0.25);
    expect(stepProgress(s.state, DEMO_RECIPE, T0 + 999_000)).toBe(1);
    s.at(480_000).tick();
    expect(stepProgress(s.state, DEMO_RECIPE, T0 + 480_000)).toBe(1);
  });

  it("is null again after the timer is cancelled", () => {
    const s = cook().run(startStepTimer);
    const id = s.state.timers[0].id;
    s.run((c) => cancelTimer(c, id));
    expect(stepProgress(s.state, DEMO_RECIPE, T0)).toBeNull();
  });

  it("holds still while paused", () => {
    const s = cook().run(startStepTimer).at(240_000).run(pause);
    expect(stepProgress(s.state, DEMO_RECIPE, T0 + 400_000)).toBe(0.5);
    s.at(300_000).run(resume);
    expect(stepProgress(s.state, DEMO_RECIPE, T0 + 300_000)).toBe(0.5);
  });
});

describe("hasUnfinishedStayTimer", () => {
  it("is true only while the current step's stay timer is running", () => {
    const s = cook();
    s.run(startStepTimer);
    expect(hasUnfinishedStayTimer(s.state)).toBe(false);
    s.run((c) => goTo(c, 3));
    expect(hasUnfinishedStayTimer(s.state)).toBe(false);
    s.at(1000).run(startStepTimer);
    expect(hasUnfinishedStayTimer(s.state)).toBe(true);
    s.run(next);
    expect(hasUnfinishedStayTimer(s.state)).toBe(false);
    s.run((c) => goTo(c, 3));
    s.at(241_000).tick();
    expect(hasUnfinishedStayTimer(s.state)).toBe(false);
  });
});

describe("elapsedMs", () => {
  it("is zero before the session starts", () => {
    expect(elapsedMs(initialState(DEMO_RECIPE), T0)).toBe(0);
  });

  it("excludes paused time, including an ongoing pause", () => {
    const s = cook().at(60_000).run(pause);
    expect(elapsedMs(s.state, T0 + 90_000)).toBe(60_000);
    s.at(100_000).run(resume);
    expect(elapsedMs(s.state, T0 + 130_000)).toBe(90_000);
  });

  it("stops at finishedAt", () => {
    const s = cook().at(200_000).run((c) => finish(c, {}));
    expect(elapsedMs(s.state, T0 + 999_999)).toBe(200_000);
  });
});

describe("summary", () => {
  it("reports duration, distinct techniques of completed steps and counts", () => {
    const s = cook();
    for (let i = 0; i < 6; i++) s.run(next);
    s.at(600_000).run((c) => finish(c, { rating: 4 }));
    expect(summary(s.state, DEMO_RECIPE)).toEqual({
      durationSeconds: 600,
      techniques: ["boil", "chop", "mince", "saute", "simmer"],
      completedSteps: 6,
      totalSteps: 10,
      plausible: true,
    });
  });

  it("is implausible when finished under 25% of the recipe's timer seconds", () => {
    const quarter = (480 + 240 + 45 + 600 + 540 + 60) * 250;
    const tooFast = cook().at(quarter - 1).run((c) => finish(c, {}));
    expect(summary(tooFast.state, DEMO_RECIPE).plausible).toBe(false);
    const justEnough = cook().at(quarter).run((c) => finish(c, {}));
    expect(summary(justEnough.state, DEMO_RECIPE).plausible).toBe(true);
  });

  it("does not count paused time towards plausibility", () => {
    const s = cook().at(1000).run(pause).at(3_600_000).run(resume).at(3_610_000).run((c) => finish(c, {}));
    expect(summary(s.state, DEMO_RECIPE)).toMatchObject({ durationSeconds: 11, plausible: false });
  });

  it("is implausible and zero-length when the session has not finished", () => {
    const s = cook().at(900_000);
    expect(summary(s.state, DEMO_RECIPE)).toMatchObject({ durationSeconds: 0, plausible: false });
  });

  it("counts every timer of a step towards plausibility", () => {
    const [boil, ...rest] = DEMO_RECIPE.steps;
    const two: Recipe = { ...DEMO_RECIPE, steps: [{ ...boil, timers: [...boil.timers, { seconds: 1000, mode: "stay", label: "More" }] }, ...rest] };
    const before = (480 + 240 + 45 + 600 + 540 + 60) * 250;
    expect(summary(cook(two).at(before).run((c) => finish(c, {})).state, two).plausible).toBe(false);
    expect(summary(cook(two).at(before + 250_000).run((c) => finish(c, {})).state, two).plausible).toBe(true);
  });

  it("treats any finished session of a timer-less recipe as plausible", () => {
    const noTimers: Recipe = { ...DEMO_RECIPE, steps: DEMO_RECIPE.steps.map((step) => ({ ...step, timers: [] })) };
    const s = cook(noTimers).at(5000).run((c) => finish(c, {}));
    expect(summary(s.state, noTimers).plausible).toBe(true);
  });
});
