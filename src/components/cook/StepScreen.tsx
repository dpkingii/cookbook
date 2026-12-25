"use client";

import { useEffect, useRef, type MouseEvent } from "react";
import { titleOf, type Recipe } from "@/lib/recipe/types";
import { goTo, ringingTimers, stepProgress, type PlayerState } from "@/lib/player";
import { Stage } from "@/components/stage";
import { TechniqueNote } from "@/components/technique/TechniqueNote";
import { stepColumn } from "./focus";
import { StepBar } from "./StepBar";
import { StepIngredients } from "./StepIngredients";
import { StepProgress } from "./StepProgress";
import { TimerDock } from "./TimerDock";
import type { AskCancel } from "./TimerQuestion";
import { TimesUp } from "./TimesUp";
import type { Run } from "./useSession";
import { DOUBLE_TAP_MS } from "./useTapGuard";

export function StepScreen({
  recipe,
  state,
  now,
  run,
  onNext,
  onBack,
  onAskCancel,
}: {
  recipe: Recipe;
  state: PlayerState;
  now: number;
  run: Run;
  onNext: () => void;
  onBack: () => void;
  onAskCancel: AskCancel;
}) {
  const i = state.currentStep;
  const step = recipe.steps[i];
  const root = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const sheetClosedAt = useRef(0);

  useEffect(() => {
    // The dialog's own close event can arrive after the second half of a double tap; this doesn't.
    const closing = new MutationObserver((changes) => {
      if (changes.some(({ target }) => !(target as HTMLDialogElement).open)) sheetClosedAt.current = Date.now();
    });
    closing.observe(root.current!, { subtree: true, attributeFilter: ["open"] });
    return () => closing.disconnect();
  }, []);

  /** The bottom sheets cover Back and Next, so a double tap that closes one would land its second half on them. */
  const dropTapAfterSheet = (e: MouseEvent) => {
    const justClosed = Date.now() - sheetClosedAt.current < DOUBLE_TAP_MS;
    sheetClosedAt.current = 0;
    if (justClosed && e.detail > 0 && bar.current?.contains(e.target as Node)) e.stopPropagation();
  };

  useEffect(() => {
    page.current?.scrollTo({ top: 0 });
    words.current?.scrollTo({ top: 0 });
  }, [i]);

  return (
    <div ref={root} onClickCapture={dropTapAfterSheet} className={`mx-auto flex min-h-0 w-full max-w-xl flex-1 flex-col px-5 ${stepColumn}`}>
      <StepProgress recipe={recipe} current={i} completed={state.completed} onGoTo={(n) => run((ctx) => goTo(ctx, n))} />

      <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1.44fr)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)_auto] lg:gap-x-12 lg:pb-8 lg:pt-2">
        {/* On a phone the picture scrolls away with the words, and shrinks to keep the title in view when timers take the room. On a laptop only the words scroll, beside it. */}
        <section ref={page} aria-label="Step" className="relative min-h-40 flex-1 overflow-y-auto pb-6 [container-type:size] lg:contents">
          <div className="tile relative h-[clamp(5.5rem,100cqh-10rem,16.5rem)] overflow-hidden lg:row-span-2 lg:h-auto">
            <Stage recipe={recipe} stepIndex={i} progress={stepProgress(state, recipe, now)} className="lg:absolute lg:inset-0" bare />
            {state.paused && (
              <div className="absolute inset-0 grid place-items-center bg-white/85">
                <p className="text-3xl font-semibold tracking-[-0.02em]">Paused</p>
              </div>
            )}
          </div>

          <div ref={words} className="relative lg:min-h-0 lg:overflow-y-auto lg:pb-8">
            <h1 tabIndex={-1} className="mt-5 text-[1.75rem] font-bold leading-[1.15] tracking-[-0.02em] text-balance outline-none lg:mt-2 lg:text-[2.5rem]">{titleOf(step)}</h1>
            <p className="mt-2 text-lg leading-[1.4] lg:mt-4 lg:text-2xl lg:leading-[1.4]">{step.text}</p>
            <StepIngredients recipe={recipe} uses={step.uses} />
            {step.cue && (
              <p className="mt-4 text-base leading-snug lg:text-lg">
                <span className="font-semibold">Done when</span> {step.cue}
              </p>
            )}
            <div className="label mt-2">
              <TechniqueNote technique={step.technique} className="inline-block min-h-11 py-3">
                <TimesUp timers={ringingTimers(state)} />
              </TechniqueNote>
              {step.heat && ` · ${step.heat} heat`}
            </div>
          </div>
        </section>

        <div className="relative flex flex-col gap-4 bg-white pb-[max(1rem,env(safe-area-inset-bottom))] pt-1 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-6 before:bg-linear-to-t before:from-white before:to-transparent lg:col-start-2 lg:pb-0">
          <TimerDock recipe={recipe} state={state} now={now} run={run} onAskCancel={onAskCancel} />
          <div ref={bar}>
            <StepBar recipe={recipe} state={state} onNext={onNext} onBack={onBack} />
          </div>
        </div>
      </div>
    </div>
  );
}
