"use client";

import type { Recipe } from "@/lib/recipe/types";
import type { Timer } from "@/lib/player";
import { AddTimer } from "./AddTimer";
import { FinishedCard, FinishedList } from "./FinishedTimers";
import { RunningCard, timerColumns } from "./RunningTimer";
import type { AskCancel } from "./TimerQuestion";
import { TimesUp } from "./TimesUp";
import { useDismissal } from "./useDismissal";
import type { TapGuard } from "./useTapGuard";

/** Every other timer that is running or finished, and the button that adds one. A finished timer never shares a row that is short of room. */
export function TimerRow({
  recipe,
  timers,
  allRinging,
  now,
  paused,
  meant,
  onAcknowledge,
  onAskCancel,
  onAdd,
}: {
  recipe: Recipe;
  timers: readonly Timer[];
  allRinging: readonly Timer[];
  now: number;
  paused: boolean;
  meant: TapGuard;
  onAcknowledge: (timerId: string) => void;
  onAskCancel: AskCancel;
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
      <div className={`flex flex-wrap gap-2 ${crowded ? "lg:flex-nowrap" : ""}`}>
        {inRow.length > 0 && (
          <ul
            data-noscroll
            aria-label="Other timers"
            className={`grid min-w-0 flex-1 grid-flow-col gap-2 overflow-x-auto rounded-[14px] [scrollbar-width:none] ${
              crowded ? "basis-full lg:basis-0" : "basis-48"
            } ${timerColumns(inRow.length)}`}
          >
            {inRow.map((t) => (
              <li key={t.id}>
                {t.status === "ringing" ? (
                  <FinishedCard timer={t} meant={meant} onDismiss={() => acknowledge(t.id)} />
                ) : (
                  <RunningCard recipe={recipe} timer={t} now={now} crowded={crowded} meant={meant} onCancel={() => onAskCancel(t, dismiss)} />
                )}
              </li>
            ))}
          </ul>
        )}
        <AddTimer place={inRow.length === 0 ? "alone" : crowded ? "below" : "beside"} disabled={paused} meant={meant} onAdd={onAdd}>
          <TimesUp timers={allRinging} />
        </AddTimer>
      </div>
    </div>
  );
}
