"use client";

import { Check } from "lucide-react";
import type { Recipe } from "@/lib/recipe/types";
import { LastNote } from "@/components/photo/PastCooks";
import { IngredientToken } from "@/components/stage";
import { buttonPrimary, pageTitle } from "@/components/ui/styles";
import { focusRing, wideColumn } from "./focus";
import { Footer } from "./Footer";
import { formatAmount } from "./format";

export function MiseScreen({
  recipe,
  checked,
  lastNote,
  onToggle,
  onStart,
}: {
  recipe: Recipe;
  checked: readonly string[];
  lastNote?: { note: string; when: string };
  onToggle: (ingredientId: string) => void;
  onStart: () => void;
}) {
  const remaining = recipe.ingredients.length - checked.length;

  return (
    <>
      <div className={`mx-auto w-full max-w-xl flex-1 px-5 pb-8 pt-5 ${wideColumn}`}>
        <p className="label">
          Mise en place · {checked.length} of {recipe.ingredients.length} out
        </p>
        <h1 className={`${pageTitle} mt-1`}>
          Get everything out first.
        </h1>
        <p className="mt-1 text-base text-[var(--mute)]">Tap each ingredient as it lands on the counter.</p>
        {lastNote && <LastNote note={lastNote.note} when={lastNote.when} className="mt-5 max-w-xl" />}

        <ul className="mt-4 lg:grid lg:grid-cols-2 lg:gap-x-12 xl:grid-cols-3">
          {recipe.ingredients.map((ingredient) => {
            const on = checked.includes(ingredient.id);
            const amount = formatAmount(ingredient);
            return (
              <li key={ingredient.id} className="border-b border-[var(--rule)]">
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => onToggle(ingredient.id)}
                  className={`flex size-full min-h-15 items-center gap-3 rounded-[12px] py-2 text-left text-base ${focusRing}`}
                >
                  <span
                    aria-hidden
                    className={`grid size-6 shrink-0 place-items-center rounded-full border ${
                      on ? "border-[var(--ink)] bg-[var(--ink)] text-white" : "border-[var(--mute)]"
                    }`}
                  >
                    {on && <Check size={16} strokeWidth={2.5} />}
                  </span>
                  <span aria-hidden className={`shrink-0 ${on ? "opacity-40" : ""}`}>
                    <IngredientToken ingredient={ingredient} size={36} />
                  </span>
                  <span className={`min-w-0 flex-1 break-words leading-snug first-letter:uppercase ${on ? "text-[var(--mute)] line-through" : ""}`}>
                    {ingredient.name}
                    {ingredient.note && <span className="text-[var(--mute)]">, {ingredient.note}</span>}
                  </span>
                  {amount && <span className="shrink-0 tabular-nums text-[var(--mute)]">{amount}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <Footer wide>
        <button type="button" onClick={onStart} className={`${buttonPrimary} w-full lg:ml-auto lg:w-auto lg:min-w-80`}>
          {remaining === 0 ? "Start cooking" : `Start cooking (${remaining} still to find)`}
        </button>
      </Footer>
    </>
  );
}
