"use client";

import { ConfirmDialog } from "@/components/editor/ConfirmDialog";
import { remainingMs, timerName, type Timer } from "@/lib/player";
import { formatClock } from "./format";
import { TimesUp } from "./TimesUp";

export type Ending = "finish" | "leave";

/** Asked before finishing or leaving stops timers from ringing. A timer may end while this is open, so it says how each one is now. */
export function TimerQuestion({
  ending,
  timers,
  now,
  onConfirm,
  onCancel,
}: {
  /** What was asked for, or null while there is nothing to ask. */
  ending: Ending | null;
  timers: readonly Timer[];
  now: number;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const running = timers.filter((t) => t.status === "running");
  const ringing = timers.filter((t) => t.status === "ringing");
  const left = (t: Timer) => formatClock(remainingMs(t, now));

  const finishTitle =
    running.length > 1
      ? `${running.length} timers are still running.`
      : running.length === 1
        ? `${timerName(running[0])} still has ${left(running[0])} left.`
        : `Time's up: ${ringing.map(timerName).join(", ")}.`;

  return (
    <ConfirmDialog
      open={ending !== null}
      title={ending === "leave" ? "Timers only ring while this screen is open." : finishTitle}
      confirmLabel={ending === "leave" ? "Leave anyway" : "Finish anyway"}
      cancelLabel="Keep cooking"
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <TimesUp timers={ringing} />
      {(ending === "leave" || timers.length > 1) && (
        <ul className="tabular-nums">
          {timers.map((t) => (
            <li key={t.id} className="break-words">
              {timerName(t)}, {t.status === "ringing" ? <span className="text-[var(--live)]">{"time's up"}</span> : `${left(t)} left`}
            </li>
          ))}
        </ul>
      )}
      {ending === "finish" && running.length > 0 && <p className="mt-1">Finishing stops {running.length > 1 ? "them" : "it"}.</p>}
    </ConfirmDialog>
  );
}
