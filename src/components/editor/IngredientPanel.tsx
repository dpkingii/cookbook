"use client";

import { IngredientToken } from "@/components/stage";
import type { TokenShape } from "@/lib/recipe/types";
import { setIngredientName, setIngredientToken } from "@/lib/recipes/edit";
import type { IngredientForm } from "@/lib/recipes/form";
import { Field } from "./Field";
import { Panel } from "./Panel";
import { inputClass, labelClass, primaryButton, secondaryButton, selectClass, smallButton } from "./ui";

const SHAPES: TokenShape[] = ["round", "bulb", "leaf", "long", "strand", "cube", "liquid", "grain", "wedge"];

export function IngredientPanel({
  index,
  ingredient,
  error,
  onChange,
  onAddAnother,
  onRemove,
  onClose,
}: {
  index: number;
  ingredient: IngredientForm;
  error: (field: string) => string | undefined;
  onChange: (next: IngredientForm) => void;
  onAddAnother: () => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const at = `ingredient-${index}`;
  const label = ingredient.name.trim() || `ingredient ${index + 1}`;
  return (
    <Panel
      title="Ingredient"
      onClose={onClose}
      action={
        <button type="button" className={smallButton} onClick={onRemove} aria-label={`Remove ${label}`}>
          Remove
        </button>
      }
      footer={
        <>
          <button type="button" className={secondaryButton} onClick={onAddAnother}>
            Add another
          </button>
          <button type="button" className={`${primaryButton} flex-1`} onClick={onClose}>
            Done
          </button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-4">
        <Field id={`${at}-name`} label="Name" error={error(`${at}-name`)} className="col-span-2">
          {(props) => (
            <input
              {...props}
              className={inputClass}
              value={ingredient.name}
              onChange={(event) => onChange(setIngredientName(ingredient, event.target.value))}
            />
          )}
        </Field>
        <Field id={`${at}-quantity`} label="Quantity" error={error(`${at}-quantity`)}>
          {(props) => (
            <input
              {...props}
              inputMode="decimal"
              placeholder="1/2"
              className={inputClass}
              value={ingredient.quantity}
              onChange={(event) => onChange({ ...ingredient, quantity: event.target.value })}
            />
          )}
        </Field>
        <Field id={`${at}-unit`} label="Unit">
          {(props) => (
            <input
              {...props}
              placeholder="tbsp"
              className={inputClass}
              value={ingredient.unit}
              onChange={(event) => onChange({ ...ingredient, unit: event.target.value })}
            />
          )}
        </Field>
        <Field id={`${at}-note`} label="Note" className="col-span-2">
          {(props) => (
            <input
              {...props}
              placeholder="finely chopped"
              className={inputClass}
              value={ingredient.note}
              onChange={(event) => onChange({ ...ingredient, note: event.target.value })}
            />
          )}
        </Field>
      </div>

      <p className={`${labelClass} mt-5`}>In the drawings</p>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <IngredientToken
          ingredient={{ ...ingredient, quantity: null, unit: null }}
          size={44}
        />
        <label className="sr-only" htmlFor={`${at}-shape`}>
          Token shape for {label}
        </label>
        <select
          id={`${at}-shape`}
          className={`${selectClass} !w-auto capitalize`}
          value={ingredient.token.shape}
          onChange={(event) =>
            onChange(setIngredientToken(ingredient, { ...ingredient.token, shape: event.target.value as TokenShape }))
          }
        >
          {SHAPES.map((shape) => (
            <option key={shape} value={shape}>
              {shape}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor={`${at}-color`}>
          Token colour for {label}
        </label>
        <input
          id={`${at}-color`}
          type="color"
          value={ingredient.token.color}
          onChange={(event) =>
            onChange(setIngredientToken(ingredient, { ...ingredient.token, color: event.target.value }))
          }
          className="size-11 shrink-0 cursor-pointer rounded-[12px] border border-[var(--rule)] bg-white p-1"
        />
      </div>
    </Panel>
  );
}
