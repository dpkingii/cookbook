"use client";

import { memo, useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import type { Recipe } from "@/lib/recipe/types";
import { remainingMs, type Timer } from "@/lib/player";
import { Stage } from "@/components/stage";
import { focusRingInside } from "./focus";
import { formatClock } from "./format";

const VesselDrawing = memo(function VesselDrawing({ recipe, stepIndex }: { recipe: Recipe; stepIndex: number }) {
  return (
    <span aria-hidden className="h-8 w-10 shrink-0 overflow-hidden">
      <Stage recipe={recipe} stepIndex={stepIndex} progress={null} bare still />
    </span>
  );
});

function ReadyCard({ timer, onAcknowledge }: { timer: Timer; onAcknowledge: (timerId: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => onAcknowledge(timer.id)}
      className={`flex h-full min-h-17 w-full flex-col justify-center rounded-[14px] border-2 border-[var(--live)] bg-[var(--live-tint)] px-3 py-1.5 text-left ${focusRingInside}`}
    >
      <span className="line-clamp-2 text-[0.9375rem] font-semibold leading-tight text-[var(--live)]">{timer.label} is ready</span>{" "}
      <span className="mt-0.5 text-base font-semibold leading-tight">Got it</span>
    </button>
  );
}

/** Every other timer that is running or finished. One finished timer leads the row; several get a block of their own so none is scrolled out of sight. */
export function TimerRow({
  recipe,
  timers,
  now,
  onAcknowledge,
  onCancel,
  children,
}: {
  recipe: Recipe;
  timers: readonly Timer[];
  now: number;
  onAcknowledge: (timerId: string) => void;
  onCancel: (timerId: string) => void;
  /** The add button, which stays put while the row scrolls. */
  children: ReactNode;
}) {
  const ringing = timers.filter((t) => t.status === "ringing");
  const running = timers.filter((t) => t.status === "running");
  const own = ringing.length > 1;
  const inRow = own ? running : [...ringing, ...running];
  const row = useRef<HTMLUListElement>(null);

  useEffect(() => {
    row.current?.scrollTo({ left: 0 });
  }, [ringing.length]);

  return (
    <>
      {own && (
        <ul aria-label="Finished timers" className="grid grid-cols-2 gap-2">
          {ringing.map((t) => (
            <li key={t.id}>
              <ReadyCard timer={t} onAcknowledge={onAcknowledge} />
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        {inRow.length > 0 && (
          <ul ref={row} data-noscroll aria-label="Other timers" className="flex min-w-0 flex-1 gap-2 overflow-x-auto rounded-[14px] [scrollbar-width:none]">
            {inRow.map((t) =>
              t.status === "ringing" ? (
                <li key={t.id} className="min-w-36 flex-1 shrink-0">
                  <ReadyCard timer={t} onAcknowledge={onAcknowledge} />
                </li>
              ) : (
                <li key={t.id} className="relative flex min-h-17 min-w-32 flex-1 shrink-0 flex-col justify-between rounded-[14px] border border-[var(--rule)] px-3 py-2">
                  <span className="label block w-0 min-w-full truncate leading-tight">{t.label}</span>
                  <div className="flex h-8 items-end justify-between gap-1">
                    <span role="timer" aria-label={`${t.label} time left`} className="text-xl font-semibold leading-tight tabular-nums">
                      {formatClock(remainingMs(t, now))}
                    </span>
                    {t.stepIndex !== null && <VesselDrawing recipe={recipe} stepIndex={t.stepIndex} />}
                  </div>
                  {t.stepIndex === null && (
                    <button
                      type="button"
                      aria-label={`Cancel ${t.label}, ${formatClock(t.seconds * 1000)}`}
                      onClick={() => onCancel(t.id)}
                      className={`absolute right-0.5 top-1.5 grid size-11 place-items-center rounded-[12px] text-[var(--mute)] hover:bg-[var(--tile)] ${focusRingInside}`}
                    >
                      <X aria-hidden className="size-4.5" />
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
        {children}
      </div>
    </>
  );
}
