import { Check } from "lucide-react";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** Seven boxes, Monday to Sunday. Cooked days are ink with a white check; today's letter is in the live colour. */
export function WeekBoxes({ cooked, today }: { cooked: readonly boolean[]; today: number | null }) {
  return (
    <ol aria-label="Days cooked this week" className="grid grid-cols-7 gap-2">
      {DAYS.map((day, i) => {
        const done = cooked[i] === true;
        const now = i === today;
        return (
          <li key={day} className="text-center">
            <span
              aria-hidden
              className={`grid aspect-square place-items-center rounded-[12px] border ${done ? "border-[var(--ink)] bg-[var(--ink)] text-white" : "border-[var(--rule)] bg-[var(--tile)]"}`}
            >
              {done && <Check size={20} strokeWidth={2.5} />}
            </span>
            <span aria-hidden className={`mt-1.5 block text-sm ${now ? "font-bold text-[var(--live)]" : "text-[var(--mute)]"}`}>
              {day[0]}
            </span>
            <span className="sr-only">
              {day}
              {now ? ", today" : ""}: {done ? "cooked" : "not cooked"}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
