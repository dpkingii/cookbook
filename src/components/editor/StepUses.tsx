import { useState } from "react";
import { Plus } from "lucide-react";
import { IngredientToken } from "@/components/stage";
import { checkbox, chip, iconChip, labelClass } from "./ui";
import { setUse, modeOf } from "@/lib/recipes/edit";
import type { IngredientForm, StepForm } from "@/lib/recipes/form";

export function StepUses({
  index,
  step,
  ingredients,
  onChange,
}: {
  index: number;
  step: StepForm;
  ingredients: IngredientForm[];
  onChange: (next: StepForm) => void;
}) {
  const [choosing, setChoosing] = useState(false);
  const named = ingredients.filter((ing) => ing.name.trim());
  const list = `step-${index}-uses`;
  const toggle = { type: "button" as const, "aria-expanded": choosing, "aria-controls": list, onClick: () => setChoosing(!choosing) };
  return (
    <fieldset className="min-w-0">
      <legend className={labelClass}>Ingredients</legend>
      {named.length === 0 ? (
        <p className="mt-1 text-sm text-[var(--mute)]">Add ingredients to the recipe first, then pick the ones this step uses.</p>
      ) : (
        <div className="mt-1 flex flex-wrap gap-2">
          {named
            .filter((ing) => modeOf(step, ing.id) !== "off")
            .map((ing) => (
              <button key={ing.id} {...toggle} className={chip}>
                {ing.name}
              </button>
            ))}
          <button {...toggle} aria-label={`Choose the ingredients of step ${index + 1}`} className={iconChip}>
            <Plus aria-hidden size={20} strokeWidth={1.75} />
          </button>
        </div>
      )}
      {choosing && (
        <ul id={list} className="mt-2">
          {named.map((ing) => {
            const mode = modeOf(step, ing.id);
            const at = `step-${index}-use-${ing.id}`;
            return (
              <li key={ing.id} className="flex flex-wrap items-center gap-x-4 gap-y-0 border-b border-[var(--rule)]">
                <label htmlFor={at} className="flex min-h-11 items-center gap-3 text-base">
                  <input
                    id={at}
                    type="checkbox"
                    checked={mode !== "off"}
                    onChange={(event) => onChange(setUse(step, ing.id, event.target.checked ? "new" : "off"))}
                    className={checkbox}
                  />
                  <IngredientToken ingredient={{ ...ing, quantity: null, unit: null }} size={28} />
                  {ing.name}
                </label>
                {mode !== "off" && (
                  <label htmlFor={`${at}-earlier`} className="flex min-h-11 items-center gap-2 text-sm text-[var(--mute)]">
                    <input
                      id={`${at}-earlier`}
                      type="checkbox"
                      checked={mode === "earlier"}
                      onChange={(event) => onChange(setUse(step, ing.id, event.target.checked ? "earlier" : "new"))}
                      className={checkbox}
                    />
                    Used earlier, add nothing new
                  </label>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </fieldset>
  );
}
