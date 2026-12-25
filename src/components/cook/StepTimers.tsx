import type { StepTimer } from "@/lib/recipe/types";
import { remainingMs, type Timer } from "@/lib/player";
import { focusRingInside } from "./focus";
import { formatClock } from "./format";

const button = `min-h-12 min-w-25 shrink-0 rounded-[14px] bg-white px-4 text-base font-semibold hover:bg-[var(--wash)] disabled:pointer-events-none disabled:opacity-40 ${focusRingInside}`;

const RANK: Partial<Record<Timer["status"], number>> = { ringing: 0, running: 1 };
const rank = (timer: Timer | null) => RANK[timer?.status ?? "done"] ?? 2;

/** The current step's own timers. Three or more scroll, with the finished and running ones on top so they stay in sight. */
export function StepTimers({
  planned,
  started,
  now,
  paused,
  onStart,
  onCancel,
  onAcknowledge,
}: {
  planned: readonly StepTimer[];
  started: readonly (Timer | null)[];
  now: number;
  paused: boolean;
  onStart: (timerIndex: number) => void;
  onCancel: (timerId: string) => void;
  onAcknowledge: (timerId: string) => void;
}) {
  if (planned.length === 0) return null;
  const many = planned.length > 2;
  const rows = planned.map((plan, index) => ({ plan, index, timer: started[index] ?? null }));
  if (many) rows.sort((a, b) => rank(a.timer) - rank(b.timer));

  return (
    <ul aria-label="This step's timers" className={`flex flex-col gap-2 ${many ? "max-h-[max(22dvh,9.5rem)] overflow-y-auto rounded-[16px]" : ""}`}>
      {rows.map(({ plan, index, timer }) => {
        const ringing = timer?.status === "ringing";
        const running = timer?.status === "running";
        return (
          <li
            key={index}
            className={`tile flex shrink-0 items-center justify-between gap-3 border-2 pl-3.5 pr-2.5 ${many ? "min-h-15 py-1" : "min-h-18 py-2"} ${
              ringing ? "border-[var(--live)] bg-[var(--live-tint)]" : "border-transparent"
            }`}
          >
            {ringing ? (
              <span className="min-w-0 text-lg font-semibold leading-tight text-[var(--live)]">{plan.label} is ready</span>
            ) : (
              <span className={`min-w-0 ${many ? "flex flex-1 items-center justify-between gap-3" : ""}`}>
                <span className={`label min-w-0 ${many ? "line-clamp-2" : "block truncate"}`}>{plan.label}</span>
                <span
                  role={running ? "timer" : undefined}
                  aria-label={running ? `${plan.label} time left` : undefined}
                  className={`block font-semibold leading-none tracking-[-0.02em] tabular-nums ${many ? "text-2xl" : "text-[2rem]"}`}
                >
                  {formatClock(running ? remainingMs(timer, now) : plan.seconds * 1000)}
                </span>
              </span>
            )}
            {ringing ? (
              <button type="button" aria-label={`Got it: ${plan.label}`} onClick={() => onAcknowledge(timer.id)} className={button}>
                Got it
              </button>
            ) : running ? (
              <button type="button" aria-label={`Cancel ${plan.label}`} onClick={() => onCancel(timer.id)} className={button}>
                Cancel
              </button>
            ) : timer?.status === "done" ? (
              <button type="button" aria-label={`Run ${plan.label} again`} onClick={() => onStart(index)} disabled={paused} className={button}>
                Run again
              </button>
            ) : (
              <button type="button" aria-label={`Start ${plan.label}`} onClick={() => onStart(index)} disabled={paused} className={button}>
                Start
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
