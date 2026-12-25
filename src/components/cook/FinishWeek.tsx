import type { Recap } from "@/lib/stats/recap";
import { WeekBoxes } from "@/components/stats/WeekBoxes";
import { buttonGhost, figure, listRow } from "@/components/ui/styles";
import { Footer } from "./Footer";
import { NextOrDone } from "./NextOrDone";

export function FinishWeek({
  streak,
  last,
  onNext,
  onBack,
}: {
  streak: Recap["streak"];
  last: boolean;
  onNext: () => void;
  onBack: () => void;
}) {
  const cooked = streak.days.filter(Boolean).length;
  return (
    <>
      <div className="mx-auto w-full max-w-xl flex-1 px-5 pb-8 pt-5">
        <p className="label">Your week</p>
        <h1 tabIndex={-1} className="sr-only outline-none">
          {streak.weeks} week streak
        </h1>
        <p aria-hidden className="mt-3">
          <span className={figure}>{streak.weeks}</span> <span className="text-base text-[var(--mute)]">week streak</span>
        </p>

        <div className="mt-6">
          <WeekBoxes cooked={streak.days} today={streak.todayIndex} />
        </div>

        <div className={`${listRow} mt-6`}>
          <span className="text-base">Days cooked</span>
          <span className="text-base font-semibold tabular-nums">{cooked} of 7</span>
        </div>
        <p className="border-t border-[var(--rule)] pt-3 text-base">
          Cook once next week and the streak becomes {streak.weeks + 1} {streak.weeks + 1 === 1 ? "week" : "weeks"}.
        </p>
      </div>

      <Footer>
        <button type="button" onClick={onBack} className={buttonGhost}>
          Back
        </button>
        <NextOrDone last={last} onNext={onNext} />
      </Footer>
    </>
  );
}
