"use client";

import { timerName, type Timer } from "@/lib/player";
import type { Recipe } from "@/lib/recipe/types";
import { focusRingInside } from "./focus";
import { RunningCard, timerColumns } from "./RunningTimer";
import { useDismissal } from "./useDismissal";
import type { AskCancel } from "./TimerQuestion";
import { useTapGuard, type TapGuard } from "./useTapGuard";

export function FinishedCard({ timer, meant, onDismiss }: { timer: Timer; meant: TapGuard; onDismiss: () => void }) {
  return (
    <button
      type="button"
      data-finished={timer.id}
      onClick={(e) => meant(e) && onDismiss()}
      className={`flex h-full min-h-17 w-full flex-col justify-center gap-0.5 rounded-[14px] border-2 border-[var(--live)] bg-[var(--live-tint)] px-3 py-1.5 text-left ${focusRingInside}`}
    >
      <span className="line-clamp-2 text-base font-semibold leading-tight text-[var(--live)]">{timerName(timer)}</span>{" "}
      <span className="flex w-full flex-wrap justify-between gap-x-2 text-[0.9375rem] leading-tight">
        <span className="font-medium text-[var(--live)]">{"Time's up"}</span> <span className="font-semibold">Got it</span>
      </span>
    </button>
  );
}

export function FinishedList({ timers, meant, onDismiss }: { timers: readonly Timer[]; meant: TapGuard; onDismiss: (timerId: string) => void }) {
  if (timers.length === 0) return null;
  return (
    <ul aria-label="Finished timers" className={`grid gap-2 ${timers.length > 1 ? "grid-cols-2" : ""}`}>
      {timers.map((t) => (
        <li key={t.id} className="min-w-0">
          <FinishedCard timer={t} meant={meant} onDismiss={() => onDismiss(t.id)} />
        </li>
      ))}
    </ul>
  );
}

/** The timers still going once the cook has moved on to the photo and rating, kept in sight above them. */
export function TimersWhileFinishing({
  recipe,
  timers,
  now,
  onAcknowledge,
  onAskCancel,
}: {
  recipe: Recipe;
  timers: readonly Timer[];
  now: number;
  onAcknowledge: (timerId: string) => void;
  onAskCancel: AskCancel;
}) {
  const { root, dismiss } = useDismissal(timers.length, "h1");
  const meant = useTapGuard();
  const ringing = timers.filter((t) => t.status === "ringing");
  const running = timers.filter((t) => t.status === "running");
  return (
    <div ref={root} className={`sticky top-0 z-20 mx-auto flex w-full max-w-xl flex-col gap-2 bg-white px-5 ${timers.length > 0 ? "py-2" : ""}`}>
      <FinishedList timers={ringing} meant={meant} onDismiss={(id) => dismiss(() => onAcknowledge(id))} />
      {running.length > 0 && (
        <ul
          data-noscroll
          aria-label="Running timers"
          className={`grid grid-flow-col gap-2 overflow-x-auto rounded-[14px] [scrollbar-width:none] ${timerColumns(running.length)}`}
        >
          {running.map((t) => (
            <li key={t.id}>
              <RunningCard recipe={recipe} timer={t} now={now} crowded={running.length > 2} meant={meant} onCancel={() => onAskCancel(t, dismiss)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
