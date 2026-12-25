"use client";

import { timerName, type Timer } from "@/lib/player";
import { focusRingInside } from "./focus";
import { useDismissal } from "./useDismissal";

export function FinishedCard({ timer, onDismiss }: { timer: Timer; onDismiss: () => void }) {
  return (
    <button
      type="button"
      data-finished
      onClick={onDismiss}
      className={`flex h-full min-h-17 w-full flex-col justify-center gap-0.5 rounded-[14px] border-2 border-[var(--live)] bg-[var(--live-tint)] px-3 py-1.5 text-left ${focusRingInside}`}
    >
      <span className="line-clamp-2 text-base font-semibold leading-tight text-[var(--live)]">{timerName(timer)}</span>{" "}
      <span className="flex w-full flex-wrap justify-between gap-x-2 text-[0.9375rem] leading-tight">
        <span className="font-medium text-[var(--live)]">{"Time's up"}</span> <span className="font-semibold">Got it</span>
      </span>
    </button>
  );
}

export function FinishedList({ timers, onDismiss }: { timers: readonly Timer[]; onDismiss: (timerId: string) => void }) {
  if (timers.length === 0) return null;
  return (
    <ul aria-label="Finished timers" className={`grid gap-2 ${timers.length > 1 ? "grid-cols-2" : ""}`}>
      {timers.map((t) => (
        <li key={t.id} className="min-w-0">
          <FinishedCard timer={t} onDismiss={() => onDismiss(t.id)} />
        </li>
      ))}
    </ul>
  );
}

/** Timers that finish once the cook has moved on to the photo and rating, kept in sight above them. */
export function FinishedTimers({ timers, onAcknowledge }: { timers: readonly Timer[]; onAcknowledge: (timerId: string) => void }) {
  const { root, dismiss } = useDismissal(timers.length, "h1");
  return (
    <div ref={root} className={`sticky top-0 z-20 mx-auto w-full max-w-xl bg-white px-5 ${timers.length > 0 ? "py-2" : ""}`}>
      <FinishedList timers={timers} onDismiss={(id) => dismiss(() => onAcknowledge(id))} />
    </div>
  );
}
