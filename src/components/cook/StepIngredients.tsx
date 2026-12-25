import type { Recipe, Step } from "@/lib/recipe/types";
import { describeUse } from "./format";

export function StepIngredients({ recipe, uses }: { recipe: Recipe; uses: Step["uses"] }) {
  if (uses.length === 0) return null;
  return (
    <ul aria-label="Ingredients for this step" className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-base leading-snug lg:mt-5 lg:text-lg">
      {uses.map((use) => {
        const ingredient = recipe.ingredients.find((x) => x.id === use.ingredientId);
        if (!ingredient) return null;
        const { amount, name, note } = describeUse(use, ingredient);
        return (
          <li key={use.ingredientId}>
            {amount && <span className="font-semibold">{amount} </span>}
            {name}
            {note && <span className="text-[var(--mute)]"> ({note})</span>}
          </li>
        );
      })}
    </ul>
  );
}
