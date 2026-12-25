import { titleOf, type Recipe } from "@/lib/recipe/types";
import { focusRing } from "./focus";

export function StepProgress({
  recipe,
  current,
  completed,
  onGoTo,
}: {
  recipe: Recipe;
  current: number;
  completed: readonly number[];
  onGoTo: (step: number) => void;
}) {
  return (
    <ol className="flex" aria-label="Steps">
      {recipe.steps.map((s, n) => (
        <li key={n} className="flex-1">
          <button
            type="button"
            aria-label={`Step ${n + 1}: ${titleOf(s)}`}
            aria-current={n === current ? "step" : undefined}
            onClick={() => onGoTo(n)}
            className={`flex h-11 w-full items-center px-px ${focusRing}`}
          >
            <span
              className={`block w-full rounded-full transition-[height,background-color] motion-reduce:transition-none ${
                n === current ? "h-2 bg-[var(--live)]" : completed.includes(n) ? "h-1 bg-[var(--live-soft)]" : "h-1 bg-[var(--rule)]"
              }`}
            />
          </button>
        </li>
      ))}
    </ol>
  );
}
