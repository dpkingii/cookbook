"use client";

import { memo } from "react";
import { X } from "lucide-react";
import type { Recipe } from "@/lib/recipe/types";
import { remainingMs, timerName, type Timer } from "@/lib/player";
import { Stage } from "@/components/stage";
import { focusRingInside } from "./focus";
import { formatClock } from "./format";
import type { TapGuard } from "./useTapGuard";

const VesselDrawing = memo(function VesselDrawing({ recipe, stepIndex }: { recipe: Recipe; stepIndex: number }) {
  return <Stage recipe={recipe} stepIndex={stepIndex} progress={null} bare still />;
});

/** The columns for a row of timer cards: three fit side by side at most, and with large text they keep their width and scroll. */
export const timerColumns = (count: number) =>
  count > 3 ? "auto-cols-[max(30%,6.25rem)]" : count > 2 ? "auto-cols-[minmax(6.25rem,1fr)]" : "auto-cols-[minmax(7rem,1fr)]";

export function RunningCard({
  recipe,
  timer,
  now,
  crowded,
  meant,
  onCancel,
}: {
  recipe: Recipe;
  timer: Timer;
  now: number;
  crowded: boolean;
  meant: TapGuard;
  onCancel: () => void;
}) {
  const name = timerName(timer);
  const left = remainingMs(timer, now);
  const clock = formatClock(left);
  return (
    <div
      className={`@container relative flex h-full min-h-17 flex-col rounded-[14px] border border-[var(--rule)] py-2 ${crowded ? "px-2 lg:px-3" : "px-3"}`}
    >
      <span className="label mb-auto line-clamp-2 leading-tight">{name}</span>
      <div className="flex h-8 items-end justify-between gap-1 pr-5">
        <span
          role="timer"
          aria-label={`${name} time left`}
          className={`shrink-0 font-semibold leading-tight tabular-nums ${clock.length > 5 ? "text-base" : "text-xl"}`}
        >
          {clock}
        </span>
        {timer.stepIndex !== null && (
          <span aria-hidden className="hidden h-8 w-10 min-w-0 overflow-hidden @min-[6.75rem]:block">
            <VesselDrawing recipe={recipe} stepIndex={timer.stepIndex} />
          </span>
        )}
      </div>
      <button
        type="button"
        aria-label={`Cancel ${name}`}
        onClick={(e) => meant(e) && onCancel()}
        className={`absolute bottom-1.5 right-0 flex size-11 items-center justify-end rounded-[12px] ${crowded ? "pr-1.5 lg:pr-2.5" : "pr-2.5"} text-[var(--mute)] ${focusRingInside}`}
      >
        <X aria-hidden className="size-4" />
      </button>
      <span aria-hidden className="mt-1 block h-[3px] shrink-0 overflow-hidden rounded-full bg-[var(--rule)]">
        <span className="block h-full rounded-full bg-[var(--live)]" style={{ width: `${(left / (timer.seconds * 1000)) * 100}%` }} />
      </span>
    </div>
  );
}
