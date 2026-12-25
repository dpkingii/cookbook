"use client";

import type { Recipe } from "@/lib/recipe/types";
import {
  acknowledgeTimer,
  addTimer,
  cancelTimer,
  otherTimers,
  ringingTimers,
  startStepTimer,
  stepTimerRows,
  type PlayerState,
} from "@/lib/player";
import { StepTimers } from "./StepTimers";
import { TimerRow } from "./TimerRow";
import type { Run } from "./useSession";
import { useTapGuard } from "./useTapGuard";

export function TimerDock({ recipe, state, now, run }: { recipe: Recipe; state: PlayerState; now: number; run: Run }) {
  const meant = useTapGuard();
  const acknowledge = (id: string) => run((ctx) => acknowledgeTimer(ctx, id));
  const cancel = (id: string) => run((ctx) => cancelTimer(ctx, id));

  return (
    <aside aria-label="Timers" className="@container flex flex-col gap-2">
      <StepTimers
        key={state.currentStep}
        rows={stepTimerRows(state, recipe)}
        now={now}
        paused={state.paused}
        meant={meant}
        onStart={(i) => run((ctx) => startStepTimer(ctx, i))}
        onCancel={cancel}
        onAcknowledge={acknowledge}
      />
      <TimerRow
        recipe={recipe}
        timers={otherTimers(state)}
        allRinging={ringingTimers(state)}
        now={now}
        paused={state.paused}
        meant={meant}
        onAcknowledge={acknowledge}
        onCancel={cancel}
        onAdd={(seconds, label) => run((ctx) => addTimer(ctx, seconds, label))}
      />
    </aside>
  );
}
