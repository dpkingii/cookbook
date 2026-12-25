import { VESSELS, type StepScene, type Vessel } from "@/lib/recipe/types";
import { setShown } from "@/lib/recipes/edit";
import type { IngredientForm, StepForm } from "@/lib/recipes/form";
import { Field } from "./Field";
import { checkbox, selectClass, VESSEL_LABEL } from "./ui";

/** Corrects a step's picture: which vessel it shows and what is in it. */
export function StepPicture({
  index,
  step,
  guess,
  ingredients,
  onChange,
}: {
  index: number;
  step: StepForm;
  /** What the picture shows while it is automatic, as the starting point for changing it. */
  guess: () => StepScene;
  ingredients: IngredientForm[];
  onChange: (next: StepForm) => void;
}) {
  const at = `step-${index}-picture`;
  const { scene } = step;
  const setVessel = (vessel: string) =>
    onChange({ ...step, scene: vessel ? { contents: scene?.contents ?? guess().contents, vessel: vessel as Vessel } : undefined });

  return (
    <div>
      <Field id={at} label="Picture">
        {(props) => (
          <select {...props} className={selectClass} value={scene?.vessel ?? ""} onChange={(event) => setVessel(event.target.value)}>
            <option value="">Automatic, from the technique</option>
            {VESSELS.map((v) => (
              <option key={v} value={v}>
                {VESSEL_LABEL[v]}
              </option>
            ))}
          </select>
        )}
      </Field>
      {scene && scene.vessel !== "none" && (
        <details className="mt-1">
          <summary className="flex min-h-11 cursor-pointer items-center text-base underline underline-offset-2">Food in the picture ({scene.contents.length})</summary>
          <ul className="flex flex-wrap gap-x-5">
            {ingredients
              .filter((ing) => ing.name.trim())
              .map((ing) => (
                <li key={ing.id}>
                  <label className="flex min-h-11 items-center gap-2 text-base">
                    <input
                      type="checkbox"
                      className={checkbox}
                      checked={scene.contents.includes(ing.id)}
                      onChange={(event) => onChange(setShown(step, ing.id, event.target.checked))}
                    />
                    {ing.name}
                  </label>
                </li>
              ))}
          </ul>
        </details>
      )}
    </div>
  );
}
