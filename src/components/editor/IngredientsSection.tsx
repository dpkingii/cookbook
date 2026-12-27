"use client";

import { useState } from "react";
import { formatAmount } from "@/components/cook/format";
import { ingredientsFromLines, moveItem } from "@/lib/recipes/edit";
import { parseQuantity, type FormState, type IngredientForm } from "@/lib/recipes/form";
import { AddButton } from "./AddButton";
import { ListRow } from "./ListRow";
import { inputClass, secondaryButton, sectionTitle, smallButton } from "./ui";

/** As the recipe will show it, or as it was typed when that is not a number yet. */
function amountOf(row: IngredientForm) {
  const quantity = parseQuantity(row.quantity);
  if (quantity === null || Number.isNaN(quantity)) return [row.quantity.trim(), row.unit.trim()].filter(Boolean).join(" ");
  return formatAmount({ ...row, quantity, unit: row.unit.trim() || null });
}

export const ingredientRow = (id: string) => `row-${id}`;

export function IngredientsSection({
  form,
  setForm,
  focusAfter,
  firstError,
  onOpen,
  onAdd,
}: {
  form: FormState;
  setForm: (update: (form: FormState) => FormState) => void;
  focusAfter: (id: string) => void;
  firstError: (prefix: string) => string | undefined;
  onOpen: (id: string) => void;
  onAdd: () => void;
}) {
  const [pasted, setPasted] = useState("");
  const [reordering, setReordering] = useState(false);
  const rows = form.ingredients;
  const moving = reordering && rows.length > 1;

  const move = (index: number, dir: -1 | 1) => {
    const to = index + dir;
    const more = dir === -1 ? to > 0 : to < rows.length - 1;
    focusAfter(`${ingredientRow(rows[index].id)}-${more === (dir === -1) ? "up" : "down"}`);
    setForm((f) => ({ ...f, ingredients: moveItem(f.ingredients, index, to) }));
  };

  const addPasted = () => {
    setForm((f) => ({ ...f, ingredients: [...f.ingredients, ...ingredientsFromLines(pasted, f.ingredients.map((row) => row.id))] }));
    setPasted("");
  };

  return (
    <section aria-labelledby="ingredients-heading">
      <div className="flex min-h-11 items-center justify-between">
        <h2 id="ingredients-heading" className={sectionTitle}>
          Ingredients
        </h2>
        {rows.length > 1 && (
          <button type="button" aria-pressed={moving} aria-label={moving ? "Done reordering ingredients" : "Reorder ingredients"} className={`${smallButton} -mr-2.5`} onClick={() => setReordering(!reordering)}>
            {moving ? "Done" : "Reorder"}
          </button>
        )}
      </div>

      <ul>
        {rows.map((row, index) => {
          const name = row.name.trim() || `Ingredient ${index + 1}`;
          return (
            <ListRow
              key={row.id}
              id={ingredientRow(row.id)}
              name={name}
              aside={amountOf(row)}
              error={firstError(`ingredient-${index}-`)}
              move={
                moving
                  ? {
                      label: name,
                      up: index > 0 ? () => move(index, -1) : undefined,
                      down: index < rows.length - 1 ? () => move(index, 1) : undefined,
                    }
                  : undefined
              }
              onOpen={() => onOpen(row.id)}
            />
          );
        })}
      </ul>

      <AddButton id="add-ingredient" onClick={onAdd}>
        Add an ingredient
      </AddButton>

      <details className="mt-1">
        <summary className="min-h-11 cursor-pointer py-2.5 text-base font-medium">Paste ingredient lines</summary>
        <label htmlFor="paste-lines" className="mt-2 block text-base font-medium">
          One ingredient per line
        </label>
        <textarea
          id="paste-lines"
          rows={5}
          value={pasted}
          onChange={(event) => setPasted(event.target.value)}
          placeholder={"2 tbsp soy sauce\n1 clove garlic, minced\n200 g rice noodles"}
          className={`${inputClass} mt-1`}
        />
        <button type="button" className={`${secondaryButton} mt-3`} onClick={addPasted} disabled={!pasted.trim()}>
          Add these ingredients
        </button>
      </details>
    </section>
  );
}
