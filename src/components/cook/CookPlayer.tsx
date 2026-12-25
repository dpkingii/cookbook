"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Pause, Play, X } from "lucide-react";
import type { Recipe } from "@/lib/recipe/types";
import { lastWith, type PastCook } from "@/lib/sessions/past-cook";
import {
  acknowledgeTimer,
  back,
  beginCooking,
  finish,
  next,
  pause,
  resume,
  ringingTimers,
  toggleMise,
} from "@/lib/player";
import { unlockAudio } from "@/lib/kitchen/chime";
import { useWakeLock } from "@/lib/kitchen/useWakeLock";
import { focusRing, stepColumn, wideColumn } from "./focus";
import { useSession } from "./useSession";
import { CookClock } from "./CookClock";
import { FinishedTimers } from "./FinishedTimers";
import { MiseScreen } from "./MiseScreen";
import { TimesUp } from "./TimesUp";
import { StepScreen } from "./StepScreen";
import { FinishScreen } from "./FinishScreen";

export function CookPlayer({ recipe, past }: { recipe: Recipe; past: PastCook[] }) {
  const { state, now, ready, run, flush, sessionId } = useSession(recipe);
  const [wrapUp, setWrapUp] = useState(false);
  const lastStep = state.currentStep === recipe.steps.length - 1;
  const cooking = state.phase === "cooking";
  const showWrapUp = state.phase === "finished" || (wrapUp && cooking);
  const stepping = cooking && !showWrapUp;

  useWakeLock(cooking && !state.paused);

  const goNext = () => {
    if (state.paused) return;
    run(next);
    if (lastStep) setWrapUp(true);
  };
  const goBack = () => {
    if (!state.paused) run(back);
  };

  useEffect(() => {
    if (!stepping) return;
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;
      // Space already presses whatever button or link has the focus.
      if (e.key === " " && e.target instanceof HTMLElement && e.target.closest("a, button")) return;
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft") {
        goBack();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!ready) return <div className="min-h-dvh bg-[var(--bg)]" />;

  return (
    <div className={`flex flex-col bg-[var(--bg)] text-[var(--ink)] ${stepping ? "h-dvh overflow-y-auto" : "min-h-dvh"}`}>
      <header
        className={`mx-auto grid w-full max-w-xl grid-cols-[1fr_minmax(0,auto)_1fr] items-center gap-1 px-5 pt-2 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:gap-3 lg:pt-4 ${stepping ? stepColumn : showWrapUp ? "" : wideColumn}`}
      >
        <Link
          href={`/recipes/${recipe.id}`}
          aria-label="Close, back to the recipe"
          className={`-ml-3 grid size-11 place-items-center rounded-[12px] hover:bg-[var(--tile)] ${focusRing}`}
        >
          <X aria-hidden className="size-6" />
        </Link>
        <div className="min-w-0 text-center lg:flex lg:items-baseline lg:gap-4 lg:text-left">
          <p className="truncate text-base font-semibold leading-tight">{recipe.title}</p>
          {!showWrapUp && <CookClock recipe={recipe} state={state} now={now} />}
        </div>
        {stepping && (
          <div className="flex items-center justify-end gap-1 lg:gap-4">
            <button
              type="button"
              onClick={() => run(state.paused ? resume : pause)}
              className={`grid size-11 place-items-center rounded-[12px] lg:flex lg:w-auto lg:gap-2 lg:px-3 lg:font-semibold ${
                state.paused ? "bg-[var(--button)] text-white hover:opacity-90" : "hover:bg-[var(--tile)]"
              } ${focusRing}`}
            >
              {state.paused ? <Play aria-hidden className="size-5" /> : <Pause aria-hidden className="size-5" />}
              <span className="sr-only lg:not-sr-only">{state.paused ? "Resume" : "Pause"}</span>
            </button>
            <p className="text-base tabular-nums text-[var(--mute)]">
              <span aria-hidden className="lg:hidden">
                {state.currentStep + 1}/{recipe.steps.length}
              </span>
              <span className="sr-only lg:not-sr-only">
                Step {state.currentStep + 1} of {recipe.steps.length}
              </span>
            </p>
          </div>
        )}
      </header>

      {state.phase === "mise" && (
        <MiseScreen
          recipe={recipe}
          checked={state.checked}
          lastNote={lastWith(past, "note")}
          onToggle={(id) => run((ctx) => toggleMise(ctx, id))}
          onStart={() => {
            unlockAudio();
            run(beginCooking);
          }}
        />
      )}
      {stepping && <StepScreen recipe={recipe} state={state} now={now} run={run} onNext={goNext} onBack={goBack} />}
      {cooking && <TimesUp timers={ringingTimers(state)} />}
      {cooking && showWrapUp && (
        <FinishedTimers timers={ringingTimers(state)} onAcknowledge={(id) => run((ctx) => acknowledgeTimer(ctx, id))} />
      )}
      {showWrapUp && (
        <FinishScreen
          recipe={recipe}
          state={state}
          past={past}
          flush={flush}
          sessionId={sessionId}
          onFinish={(result) => run((ctx) => finish(ctx, result))}
          onBackToSteps={() => setWrapUp(false)}
        />
      )}
    </div>
  );
}
