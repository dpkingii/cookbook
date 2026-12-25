"use client";

import { remainingMs, type StepTimerRow } from "@/lib/player";
import { focusRing } from "./focus";
import { formatClock } from "./format";
import type { TapGuard } from "./useTapGuard";

/** The current step's own timers, in the recipe's order. Three or more sit two to a line so all of them stay in sight. With large text everything wraps, so the time is never cut off. */
export function StepTimers({
  rows,
  now,
  paused,
  meant,
  onStart,
  onCancel,
  onAcknowledge,
}: {
  rows: readonly StepTimerRow[];
  now: number;
  paused: boolean;
  meant: TapGuard;
  onStart: (timerIndex: number) => void;
  onCancel: (timerId: string) => void;
  onAcknowledge: (timerId: string) => void;
}) {
  if (rows.length === 0) return null;
  const many = rows.length > 2;

  const actionFor = ({ index, label, timer }: StepTimerRow) => {
    if (timer?.status === "ringing") return { text: "Got it", name: `Got it: ${label}`, act: () => onAcknowledge(timer.id) };
    if (timer?.status === "running") return { text: "Cancel", name: `Cancel ${label}`, act: () => onCancel(timer.id) };
    const start = () => onStart(index);
    if (timer?.status === "done") return { text: many ? "Again" : "Run again", name: `Run ${label} again`, act: start, starts: true };
    return { text: "Start", name: `Start ${label}`, act: start, starts: true };
  };

  return (
    <ul aria-label="This step's timers" className={`grid gap-2 ${many ? "@min-[17rem]:grid-cols-2" : ""}`}>
      {rows.map((row) => {
        const { index, label, seconds, timer } = row;
        const ringing = timer?.status === "ringing";
        const running = timer?.status === "running";
        const { text, name, act, starts } = actionFor(row);
        const heading = ringing ? "font-semibold text-[var(--live)]" : "label";
        const button = (
          <button
            type="button"
            aria-label={name}
            disabled={starts && paused}
            onClick={(e) => meant(e) && act()}
            className={`shrink-0 rounded-[14px] bg-white font-semibold hover:bg-[var(--wash)] disabled:pointer-events-none disabled:opacity-40 ${
              many ? "min-h-11 min-w-16 px-2.5 text-[0.9375rem]" : "ml-auto min-h-12 px-4 text-base @min-[17rem]:min-w-25"
            } ${focusRing}`}
          >
            {text}
          </button>
        );
        const clock = formatClock(running ? remainingMs(timer, now) : seconds * 1000);
        const size = many ? (clock.length > 5 ? "text-xl" : "text-2xl") : clock.length > 5 ? "text-2xl" : "text-[2rem]";
        const time = ringing ? (
          <span className={`block font-medium leading-tight text-[var(--live)] ${many ? "text-[0.9375rem]" : "text-base"}`}>{"Time's up"}</span>
        ) : (
          <span
            role={running ? "timer" : undefined}
            aria-label={running ? `${label} time left` : undefined}
            className={`block font-semibold leading-none tracking-[-0.02em] tabular-nums ${size}`}
          >
            {clock}
          </span>
        );
        return (
          <li
            key={index}
            className={`tile min-w-0 border-2 ${ringing ? "border-[var(--live)] bg-[var(--live-tint)]" : "border-transparent"} ${
              many ? "flex flex-col justify-between gap-1 py-1.5 pl-2.5 pr-1.5 @min-[17rem]:last:odd:col-span-2" : "flex min-h-18 flex-wrap items-center gap-x-3 gap-y-2 py-2 pl-3.5 pr-2.5"
            }`}
          >
            {many ? (
              <>
                <span className={`${heading} line-clamp-2 leading-tight`}>{label}</span>
                <span className="flex flex-wrap items-center justify-between gap-1">
                  {time}
                  {button}
                </span>
              </>
            ) : (
              <>
                <span className="min-w-0 flex-1 basis-30">
                  <span className={`${heading} ${ringing ? "line-clamp-2 text-lg leading-tight" : "block truncate"}`}>{label}</span>
                  {time}
                </span>
                {button}
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}
