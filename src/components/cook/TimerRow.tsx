"use client";

import { memo } from "react";
import { X } from "lucide-react";
import type { Recipe } from "@/lib/recipe/types";
import { remainingMs, timerName, type Timer } from "@/lib/player";
import { Stage } from "@/components/stage";
import { AddTimer } from "./AddTimer";
import { FinishedCard, FinishedList } from "./FinishedTimers";
import { focusRingInside } from "./focus";
import { formatClock } from "./format";
import { TimesUp } from "./TimesUp";
import { useDismissal } from "./useDismissal";
import type { TapGuard } from "./useTapGuard";

const VesselDrawing = memo(function VesselDrawing({ recipe, stepIndex }: { recipe: Recipe; stepIndex: number }) {
  return <Stage recipe={recipe} stepIndex={stepIndex} progress={null} bare still />;
});

/** Every other timer that is running or finished, and the button that adds one. A finished timer never shares a row that is short of room. */
export function TimerRow({
  recipe,
  timers,
  allRinging,
  now,
  paused,
  meant,
  onAcknowledge,
  onCancel,
  onAdd,
}: {
  recipe: Recipe;
  timers: readonly Timer[];
  allRinging: readonly Timer[];
  now: number;
  paused: boolean;
  meant: TapGuard;
  onAcknowledge: (timerId: string) => void;
  onCancel: (timerId: string) => void;
  onAdd: (seconds: number, label: string) => void;
}) {
  const { root, dismiss } = useDismissal(timers.length, "[data-add-timer]");
  const ringing = timers.filter((t) => t.status === "ringing");
  const running = timers.filter((t) => t.status === "running");
  const apart = ringing.length > 1 || timers.length > 2;
  const inRow = apart ? running : timers;
  const crowded = inRow.length > 2;
  const acknowledge = (id: string) => dismiss(() => onAcknowledge(id));

  return (
    <div ref={root} className="flex flex-col gap-2">
      {apart && <FinishedList timers={ringing} meant={meant} onDismiss={acknowledge} />}
      <div className={`flex gap-2 ${crowded ? "flex-wrap lg:flex-nowrap" : ""}`}>
        {inRow.length > 0 && (
          <ul
            data-noscroll
            aria-label="Other timers"
            className={`grid min-w-0 flex-1 grid-flow-col gap-2 overflow-x-auto rounded-[14px] [scrollbar-width:none] ${
              crowded ? "basis-full lg:basis-0" : ""
            } ${inRow.length > 3 ? "auto-cols-[30%]" : "auto-cols-[minmax(0,1fr)]"}`}
          >
            {inRow.map((t) =>
              t.status === "ringing" ? (
                <li key={t.id}>
                  <FinishedCard timer={t} meant={meant} onDismiss={() => acknowledge(t.id)} />
                </li>
              ) : (
                <li
                  key={t.id}
                  className={`relative flex h-full min-h-17 flex-col rounded-[14px] border border-[var(--rule)] py-2 ${crowded ? "px-2 lg:px-3" : "px-3"}`}
                >
                  <span className="label mb-auto line-clamp-2 leading-tight">{timerName(t)}</span>
                  <div className="flex h-8 items-end justify-between gap-1">
                    <span role="timer" aria-label={`${timerName(t)} time left`} className="text-xl font-semibold leading-tight tabular-nums">
                      {formatClock(remainingMs(t, now))}
                    </span>
                    {t.stepIndex !== null && (
                      <span aria-hidden className={`h-8 w-10 shrink-0 overflow-hidden ${crowded ? "hidden lg:block" : ""}`}>
                        <VesselDrawing recipe={recipe} stepIndex={t.stepIndex} />
                      </span>
                    )}
                  </div>
                  {t.stepIndex === null && (
                    <button
                      type="button"
                      aria-label={`Cancel ${timerName(t)}`}
                      onClick={(e) => meant(e) && dismiss(() => onCancel(t.id))}
                      className={`absolute bottom-1.5 right-0 flex size-11 items-center justify-end rounded-[12px] ${crowded ? "pr-1.5 lg:pr-2.5" : "pr-2.5"} text-[var(--mute)] ${focusRingInside}`}
                    >
                      <X aria-hidden className="size-4" />
                    </button>
                  )}
                  <span aria-hidden className="mt-1 block h-[3px] overflow-hidden rounded-full bg-[var(--rule)]">
                    <span className="block h-full rounded-full bg-[var(--live)]" style={{ width: `${(remainingMs(t, now) / (t.seconds * 1000)) * 100}%` }} />
                  </span>
                </li>
              ),
            )}
          </ul>
        )}
        <AddTimer place={inRow.length === 0 ? "alone" : crowded ? "below" : "beside"} disabled={paused} meant={meant} onAdd={onAdd}>
          <TimesUp timers={allRinging} />
        </AddTimer>
      </div>
    </div>
  );
}
