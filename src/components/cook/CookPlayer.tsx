"use client";

import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pause, Play, X } from "lucide-react";
import { scaleOf, scaleRecipe } from "@/lib/recipe/scale";
import type { Recipe } from "@/lib/recipe/types";
import { lastWith, type PastCook } from "@/lib/sessions/past-cook";
import {
  acknowledgeTimer,
  activeTimers,
  back,
  beginCooking,
  cancelTimer,
  finish,
  next,
  pause,
  resume,
  ringingTimers,
  toggleMise,
} from "@/lib/player";
import { unlockAudio } from "@/lib/kitchen/chime";
import { useWakeLock } from "@/lib/kitchen/useWakeLock";
import { useBackGuard } from "@/lib/useBackGuard";
import { focusRing, stepColumn, wideColumn } from "./focus";
import { useSession } from "./useSession";
import { CookClock } from "./CookClock";
import { TimersWhileFinishing } from "./FinishedTimers";
import { MiseScreen } from "./MiseScreen";
import { TimerQuestion, type AskCancel, type Ending } from "./TimerQuestion";
import { TimesUp } from "./TimesUp";
import { StepScreen } from "./StepScreen";
import { FinishScreen } from "./FinishScreen";
import { useFinishDraft } from "./useFinishDraft";
import { DOUBLE_TAP_MS, SAME_SPOT_PX } from "./useTapGuard";

const GESTURES = ["pointerup", "click", "keydown"];

export function CookPlayer({
  saved,
  scale: asked,
  past,
}: {
  /** The recipe as written, before it is scaled to the servings of this cook. */
  saved: Recipe;
  /** The servings in the address, as `scaleOf` writes them. */
  scale: string;
  past: PastCook[];
}) {
  const { state, scale, now, ready, run, flush, sessionId } = useSession(saved, asked);
  const recipe = useMemo(
    () => scaleRecipe(saved, scaleOf(saved, Object.fromEntries(new URLSearchParams(scale))).factor),
    [saved, scale],
  );
  const router = useRouter();
  const [wrapUp, setWrapUp] = useState(false);
  const draft = useFinishDraft();
  const [question, setQuestion] = useState<{ ending: Ending; go: () => void } | null>(null);
  const questionChangedAt = useRef(0);
  const lastTap = useRef<{ x: number; y: number } | null>(null);
  const focusStep = useRef(false);
  const recipeHref = `/recipes/${recipe.id}${scale}`;
  const timers = activeTimers(state);
  const cancelId = question && typeof question.ending === "object" ? question.ending.id : null;
  const cancelling = timers.find((t) => t.id === cancelId && t.status === "running");
  /** A timer that ends while its question is open has nothing left to cancel, so the question goes and it rings. */
  const ending = cancelId ? (cancelling ?? null) : (question?.ending ?? null);
  const rangInstead = cancelId !== null && !cancelling;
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

  useEffect(() => {
    for (const gesture of GESTURES) window.addEventListener(gesture, unlockAudio, true);
    return () => {
      for (const gesture of GESTURES) window.removeEventListener(gesture, unlockAudio, true);
    };
  }, []);

  useEffect(() => {
    if (!stepping || !focusStep.current) return;
    focusStep.current = false;
    document.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
  }, [stepping]);

  useEffect(() => {
    if (!rangInstead) return;
    questionChangedAt.current = Date.now();
    lastTap.current = null;
    document.querySelector<HTMLElement>(`[data-finished="${cancelId}"]`)?.focus({ preventScroll: true });
  }, [rangInstead, cancelId]);

  const backToSteps = () => {
    focusStep.current = true;
    setWrapUp(false);
  };

  const ask = (next: typeof question) => {
    questionChangedAt.current = Date.now();
    setQuestion(next);
  };

  /** A question comes and goes under the finger, so the second half of a double tap would answer it or land on what it covered. */
  const dropDoubleTap = (e: MouseEvent) => {
    const last = lastTap.current;
    lastTap.current = { x: e.clientX, y: e.clientY };
    const keyed = e.detail === 0;
    if (Date.now() - questionChangedAt.current >= DOUBLE_TAP_MS) return;
    // With no last tap the question went by itself, and a tap anywhere may have been meant for it.
    if (!keyed && last && Math.hypot(e.clientX - last.x, e.clientY - last.y) >= SAME_SPOT_PX) return;
    e.preventDefault();
    e.stopPropagation();
  };

  const askCancel: AskCancel = (timer, dismiss) =>
    ask({ ending: timer, go: () => dismiss(() => run((ctx) => cancelTimer(ctx, timer.id))) });

  // Paused timers wait for the cook to come back, so leaving costs them nothing.
  const counting = !state.paused && timers.some((t) => t.status === "running");
  const arm = useBackGuard(counting, (go) => ask({ ending: "leave", go }));

  if (!ready) return <div className="min-h-dvh bg-[var(--bg)]" />;

  return (
    <div onClickCapture={dropDoubleTap} className={`flex flex-col bg-[var(--bg)] text-[var(--ink)] ${stepping ? "h-dvh overflow-y-auto" : "min-h-dvh"}`}>
      {/* With large text the name and the clock take a line of their own, under the buttons. */}
      <header className={`mx-auto w-full max-w-xl px-5 pt-2 lg:pt-4 ${stepping ? stepColumn : showWrapUp ? "" : wideColumn}`}>
        <div className="@container">
          <div className="grid grid-cols-[1fr_auto] items-center gap-1 max-lg:@min-[17rem]:grid-cols-[1fr_minmax(0,auto)_1fr] lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:gap-3">
            <Link
              href={recipeHref}
              aria-label="Close, back to the recipe"
              onNavigate={(e) => {
                if (!counting) return;
                e.preventDefault();
                ask({ ending: "leave", go: () => router.push(recipeHref) });
              }}
              className={`-ml-3 grid size-11 place-items-center rounded-[12px] hover:bg-[var(--tile)] ${focusRing}`}
            >
              <X aria-hidden className="size-6" />
            </Link>
            <div className="order-last col-span-2 min-w-0 text-center max-lg:@min-[17rem]:order-none max-lg:@min-[17rem]:col-span-1 lg:order-none lg:col-span-1 lg:flex lg:items-baseline lg:gap-4 lg:text-left">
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
          </div>
        </div>
      </header>

      {/* Before the screens, because closing it has to let go of the focus before the next screen can take it. */}
      <TimerQuestion
        ending={ending}
        timers={timers}
        now={now}
        onConfirm={() => {
          question?.go();
          ask(null);
        }}
        onCancel={() => {
          if (question?.ending === "finish") backToSteps();
          ask(null);
          arm();
        }}
      />

      {state.phase === "mise" && (
        <MiseScreen
          recipe={recipe}
          checked={state.checked}
          lastNote={lastWith(past, "note")}
          onToggle={(id) => run((ctx) => toggleMise(ctx, id))}
          onStart={() => run(beginCooking)}
        />
      )}
      {stepping && <StepScreen recipe={recipe} state={state} now={now} run={run} onNext={goNext} onBack={goBack} onAskCancel={askCancel} />}
      {cooking && <TimesUp timers={ringingTimers(state)} />}
      {cooking && showWrapUp && (
        <TimersWhileFinishing
          recipe={recipe}
          timers={timers}
          now={now}
          onAcknowledge={(id) => run((ctx) => acknowledgeTimer(ctx, id))}
          onAskCancel={askCancel}
        />
      )}
      {showWrapUp && (
        <FinishScreen
          recipe={recipe}
          state={state}
          past={past}
          draft={draft}
          flush={flush}
          sessionId={sessionId}
          confirmFinish={(go) => (counting ? ask({ ending: "finish", go }) : go())}
          onFinish={(result) => run((ctx) => finish(ctx, result))}
          onBackToSteps={backToSteps}
        />
      )}
    </div>
  );
}
