import { elapsedMs, type PlayerState } from "@/lib/player";
import type { Recipe } from "@/lib/recipe/types";
import { formatElapsed } from "./format";

/**
 * Time spent cooking against the recipe's own estimate, in the header.
 * Pauses don't count. Going over is stated plainly, never as a warning: a beginner is
 * expected to take longer than the recipe says.
 */
export function CookClock({ recipe, state, now }: { recipe: Recipe; state: PlayerState; now: number }) {
  const estimate = recipe.prepMinutes + recipe.cookMinutes;
  const ms = elapsedMs(state, now);
  const over = estimate > 0 && Math.floor(ms / 60_000) >= estimate;

  return (
    <p className="whitespace-nowrap text-sm leading-tight tabular-nums text-[var(--mute)]">
      <span className="sr-only">Cooking for </span>
      {formatElapsed(ms)}
      {estimate > 0 && (
        <>
          <span aria-hidden> of </span>
          <span className="sr-only">. The recipe estimates </span>
          {estimate} min
          {over && <span className="sr-only">, and you are past it</span>}
        </>
      )}
    </p>
  );
}
