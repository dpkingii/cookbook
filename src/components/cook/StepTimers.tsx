"use client";

import { remainingMs, type StepTimerRow } from "@/lib/player";
import { focusRing } from "./focus";
import { formatClock } from "./format";
import { useTapGuard } from "./useTapGuard";

/** The current step's own timers, in the recipe's order. Three or more sit two to a line so all of them stay in sight. */
export function StepTimers({
  rows,
  now,
  paused,
  onStart,
  onCancel,
  onAcknowledge,
}: {
  rows: readonly StepTimerRow[];
  now: number;
  paused: boolean;
  onStart: (timerIndex: number) => void;
  onCancel: (timerId: string) => void;
  onAcknowledge: (timerId: string) => void;
}) {
  const meant = useTapGuard();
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
    <ul aria-label="This step's timers" className={`grid gap-2 ${many ? "grid-cols-2" : ""}`}>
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
            onClick={() => meant(index) && act()}
            className={`shrink-0 rounded-[14px] bg-white font-semibold hover:bg-[var(--wash)] disabled:pointer-events-none disabled:opacity-40 ${
              many ? "min-h-11 min-w-16 px-2.5 text-[0.9375rem]" : "min-h-12 min-w-25 px-4 text-base"
            } ${focusRing}`}
          >
            {text}
          </button>
        );
        const time = ringing ? (
          <span className={`block font-medium leading-tight text-[var(--live)] ${many ? "text-[0.9375rem]" : "text-base"}`}>{"Time's up"}</span>
        ) : (
          <span
            role={running ? "timer" : undefined}
            aria-label={running ? `${label} time left` : undefined}
            className={`block font-semibold leading-none tracking-[-0.02em] tabular-nums ${many ? "text-2xl" : "text-[2rem]"}`}
          >
            {formatClock(running ? remainingMs(timer, now) : seconds * 1000)}
          </span>
        );
        return (
          <li
            key={index}
            className={`tile min-w-0 border-2 ${ringing ? "border-[var(--live)] bg-[var(--live-tint)]" : "border-transparent"} ${
              many ? "flex flex-col justify-between gap-1 py-1.5 pl-2.5 pr-1.5 last:odd:col-span-2" : "flex min-h-18 items-center justify-between gap-3 py-2 pl-3.5 pr-2.5"
            }`}
          >
            {many ? (
              <>
                <span className={`${heading} line-clamp-2 leading-tight`}>{label}</span>
                <span className="flex items-center justify-between gap-1">
                  {time}
                  {button}
                </span>
              </>
            ) : (
              <>
                <span className="min-w-0">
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
