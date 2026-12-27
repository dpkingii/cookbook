"use client";

import { useState } from "react";
import { formatDuration } from "@/components/cook/format";
import type { Recipe } from "@/lib/recipe/types";
import { moveItem } from "@/lib/recipes/edit";
import type { FormState } from "@/lib/recipes/form";
import { AddButton } from "./AddButton";
import { ListRow } from "./ListRow";
import { errorClass, sectionTitle, smallButton } from "./ui";

export const stepRow = (key: string) => `row-${key}`;

function detailOf(recipe: Recipe, index: number) {
  const step = recipe.steps[index];
  const names = step.uses.flatMap((use) => recipe.ingredients.find((ing) => ing.id === use.ingredientId)?.name ?? []);
  return [names.join(", "), ...step.timers.map((t) => `${formatDuration(t.seconds)} timer`)].filter(Boolean).join(" · ");
}

export function StepsSection({
  form,
  recipe,
  setForm,
  focusAfter,
  firstError,
  error,
  onOpen,
  onAdd,
}: {
  form: FormState;
  recipe: Recipe;
  setForm: (update: (form: FormState) => FormState) => void;
  focusAfter: (id: string) => void;
  /** The first problem of a row, by the start of its field ids. */
  firstError: (prefix: string) => string | undefined;
  error: (field: string) => string | undefined;
  onOpen: (key: string) => void;
  onAdd: () => void;
}) {
  const { steps } = form;
  const [reordering, setReordering] = useState(false);
  const moving = reordering && steps.length > 1;

  const move = (index: number, dir: -1 | 1) => {
    const to = index + dir;
    const more = dir === -1 ? to > 0 : to < steps.length - 1;
    focusAfter(`${stepRow(steps[index].key)}-${more === (dir === -1) ? "up" : "down"}`);
    setForm((f) => ({ ...f, steps: moveItem(f.steps, index, to) }));
  };

  return (
    <section aria-labelledby="steps-heading">
      <div className="flex min-h-11 items-center justify-between">
        <h2 id="steps-heading" className={sectionTitle}>
          Steps
        </h2>
        {steps.length > 1 && (
          <button type="button" aria-pressed={moving} className={`${smallButton} -mr-2.5`} onClick={() => setReordering(!reordering)}>
            {moving ? "Done" : "Reorder"}
          </button>
        )}
      </div>
      <ol>
        {steps.map((step, index) => (
          <ListRow
            key={step.key}
            id={stepRow(step.key)}
            number={index + 1}
            name={step.title.trim() || step.text.trim() || "New step"}
            detail={detailOf(recipe, index)}
            error={firstError(`step-${index}-`)}
            move={
              moving
                ? {
                    label: `step ${index + 1}`,
                    up: index > 0 ? () => move(index, -1) : undefined,
                    down: index < steps.length - 1 ? () => move(index, 1) : undefined,
                  }
                : undefined
            }
            onOpen={() => onOpen(step.key)}
          />
        ))}
      </ol>
      {error("add-step") && <p className={`mt-3 ${errorClass}`}>{error("add-step")}</p>}
      <AddButton id="add-step" onClick={onAdd}>
        Add a step
      </AddButton>
    </section>
  );
}
