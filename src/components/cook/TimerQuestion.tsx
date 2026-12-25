"use client";

import { ConfirmDialog } from "@/components/editor/ConfirmDialog";
import { remainingMs, timerName, type Timer } from "@/lib/player";
import { formatClock } from "./format";
import { TimesUp } from "./TimesUp";

/** What was asked for: to finish, to leave, or to cancel one timer. */
export type Ending = "finish" | "leave" | Timer;

/** `dismiss` cancels it for the row it is in, which then moves the focus on. */
export type AskCancel = (timer: Timer, dismiss: (action: () => void) => void) => void;

/** Asked before anything stops a timer from ringing. A timer may end while this is open, so it says how each one is now. */
export function TimerQuestion({
  ending,
  timers,
  now,
  onConfirm,
  onCancel,
}: {
  /** Null while there is nothing to ask. */
  ending: Ending | null;
  timers: readonly Timer[];
  now: number;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const running = timers.filter((t) => t.status === "running");
  const ringing = timers.filter((t) => t.status === "ringing");
  const left = (t: Timer) => formatClock(remainingMs(t, now));

  const cancelling = ending !== null && typeof ending === "object" ? ending : null;

  const finishTitle =
    running.length > 1
      ? `${running.length} timers are still running.`
      : running.length === 1
        ? `${timerName(running[0])} still has ${left(running[0])} left.`
        : `Time's up: ${ringing.map(timerName).join(", ")}.`;

  return (
    <ConfirmDialog
      open={ending !== null}
      title={cancelling ? `Cancel ${timerName(cancelling)}?` : ending === "leave" ? "Timers only ring while this screen is open." : finishTitle}
      confirmLabel={cancelling ? "Cancel timer" : ending === "leave" ? "Leave anyway" : "Finish anyway"}
      cancelLabel={cancelling ? "Keep timer" : "Keep cooking"}
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <TimesUp timers={ringing} />
      {cancelling && <p className="tabular-nums">{left(cancelling)} left.</p>}
      {!cancelling && (ending === "leave" || timers.length > 1) && (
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
