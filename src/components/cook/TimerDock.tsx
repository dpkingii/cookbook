"use client";

import type { Recipe } from "@/lib/recipe/types";
import {
  acknowledgeTimer,
  addTimer,
  cancelTimer,
  otherTimers,
  ringingTimers,
  startStepTimer,
  timersForStep,
  type PlayerState,
} from "@/lib/player";
import { unlockAudio } from "@/lib/kitchen/chime";
import { AddTimer } from "./AddTimer";
import { StepTimers } from "./StepTimers";
import { TimerRow } from "./TimerRow";
import type { Run } from "./useSession";

export function TimerDock({ recipe, state, now, run }: { recipe: Recipe; state: PlayerState; now: number; run: Run }) {
  const others = otherTimers(state);
  const acknowledge = (id: string) => run((ctx) => acknowledgeTimer(ctx, id));
  const cancel = (id: string) => run((ctx) => cancelTimer(ctx, id));
  // After a reload mid-cook, the first tap here is what lets the chime play again.
  const start = (command: Parameters<Run>[0]) => {
    unlockAudio();
    run(command);
  };

  return (
    <aside aria-label="Timers" className="flex flex-col gap-2">
      {/* A log reads out each newly finished timer once, and stays quiet when one is dismissed. */}
      <div role="log" aria-live="assertive" aria-relevant="additions" className="sr-only">
        {ringingTimers(state).map((t) => (
          <p key={t.id}>{t.label} is ready</p>
        ))}
      </div>
      <StepTimers
        key={state.currentStep}
        planned={recipe.steps[state.currentStep].timers}
        started={timersForStep(state, state.currentStep)}
        now={now}
        paused={state.paused}
        onStart={(i) => start((ctx) => startStepTimer(ctx, i))}
        onCancel={cancel}
        onAcknowledge={acknowledge}
      />
      <TimerRow recipe={recipe} timers={others} now={now} onAcknowledge={acknowledge} onCancel={cancel}>
        <AddTimer
          alone={!others.some((t) => t.status === "running") && others.length !== 1}
          disabled={state.paused}
          onAdd={(seconds) => start((ctx) => addTimer(ctx, seconds))}
        />
      </TimerRow>
    </aside>
  );
}
