"use client";

import { useId, useState } from "react";
import { ChevronRight } from "lucide-react";
import { TECHNIQUE_STATION, STATIONS, titleOf, type Heat, type Recipe, type StepScene, type Technique } from "@/lib/recipe/types";
import { guessStep } from "@/lib/recipes/edit";
import type { FormState, StepForm } from "@/lib/recipes/form";
import { Stage } from "@/components/stage";
import { sceneAt } from "@/components/stage/contents";
import { Field } from "./Field";
import { Panel } from "./Panel";
import { StepPicture } from "./StepPicture";
import { StepTimer } from "./StepTimer";
import { StepUses } from "./StepUses";
import { errorClass, inputClass, primaryButton, secondaryButton, selectClass, smallButton } from "./ui";

const STATION_LABEL = {
  board: "Cutting board",
  bowl: "Mixing bowl",
  pan: "Pan",
  pot: "Pot",
  oven: "Oven",
  rest: "Resting and serving",
} as const;

const TEXT_LIMIT = 160;

export function StepPanel({
  form,
  recipe,
  index,
  step,
  error,
  setForm,
  focusAfter,
  onGo,
  onRemove,
  onClose,
}: {
  form: FormState;
  /** The form as a recipe, for the drawing. */
  recipe: Recipe;
  index: number;
  step: StepForm;
  error: (field: string) => string | undefined;
  setForm: (update: (form: FormState) => FormState) => void;
  focusAfter: (id: string) => void;
  onGo: (index: number) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const at = `step-${index}`;
  const picture = useId();
  const [changing, setChanging] = useState(false);
  const { length } = step.text;
  const drawn = recipe.steps[index];
  const last = index === form.steps.length - 1;
  const onChange = (next: StepForm) => setForm((f) => ({ ...f, steps: f.steps.map((s) => (s.key === step.key ? next : s)) }));
  const guess = (): StepScene => {
    const { vessel, items } = sceneAt(recipe, index, null);
    return { vessel, contents: items.map((it) => it.ingredient.id) };
  };

  return (
    <Panel
      title={`Step ${index + 1} of ${form.steps.length}`}
      onClose={onClose}
      action={
        <button type="button" className={smallButton} onClick={onRemove} aria-label={`Remove step ${index + 1}`}>
          Remove
        </button>
      }
      footer={
        <>
          {index > 0 && (
            <button type="button" className={secondaryButton} onClick={() => onGo(index - 1)}>
              Back
            </button>
          )}
          <button type="button" className={`${primaryButton} flex-1`} onClick={() => (last ? onClose() : onGo(index + 1))}>
            {last ? "Done" : "Next step"}
          </button>
        </>
      }
    >
      <div className="tile relative aspect-[2/1] w-full overflow-hidden">
        <div className="mx-auto aspect-[13/9] h-full">
          <Stage recipe={recipe} stepIndex={index} progress={drawn.timers.length ? 0.6 : null} bare />
        </div>
        <button
          type="button"
          aria-expanded={changing}
          aria-controls={picture}
          aria-label="Change the picture"
          onClick={() => setChanging(!changing)}
          className={`${secondaryButton} absolute bottom-2 right-2 min-h-11 text-sm`}
        >
          Change
        </button>
      </div>
      {changing && (
        <div id={picture} className="mt-3">
          <StepPicture index={index} step={step} guess={guess} ingredients={form.ingredients} onChange={onChange} />
        </div>
      )}

      <div className="mt-4 grid gap-4">
        <Field id={`${at}-title`} label="Title">
          {(props) => (
            <input
              {...props}
              placeholder={titleOf({ ...drawn, title: undefined })}
              className={inputClass}
              value={step.title}
              onChange={(event) => onChange({ ...step, title: event.target.value })}
            />
          )}
        </Field>

        <div>
          <Field id={`${at}-text`} label="What to do" error={error(`${at}-text`)}>
            {(props) => (
              <textarea
                {...props}
                rows={3}
                className={inputClass}
                value={step.text}
                onChange={(event) => onChange({ ...step, text: event.target.value })}
              />
            )}
          </Field>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <p aria-live="polite" className={`${errorClass} empty:hidden`}>
              {length > TEXT_LIMIT && `${length} characters is long for a step screen. Try splitting it in two.`}
            </p>
            <button type="button" className={`${smallButton} -mr-2.5 ml-auto`} onClick={() => onChange(guessStep(step))}>
              Fill in from the text
            </button>
          </div>
        </div>

        <StepTimer index={index} step={step} error={error} setForm={setForm} focusAfter={focusAfter} />

        <StepUses index={index} step={step} ingredients={form.ingredients} onChange={onChange} />

        <details className="group border-t border-[var(--rule)]">
          <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2 text-base [&::-webkit-details-marker]:hidden">
            <span className="font-semibold">More</span>
            <span className="flex-1 text-[var(--mute)]">Heat, technique, when it&rsquo;s done</span>
            <ChevronRight aria-hidden size={18} className="text-[var(--mute)] group-open:rotate-90" />
          </summary>
          <div className="grid gap-5 pb-2">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id={`${at}-technique`} label="Technique">
                {(props) => (
                  <select
                    {...props}
                    className={`${selectClass} capitalize`}
                    value={step.technique}
                    onChange={(event) => onChange({ ...step, technique: event.target.value as Technique })}
                  >
                    {STATIONS.map((station) => (
                      <optgroup key={station} label={STATION_LABEL[station]}>
                        {(Object.keys(TECHNIQUE_STATION) as Technique[])
                          .filter((t) => TECHNIQUE_STATION[t] === station)
                          .map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                      </optgroup>
                    ))}
                  </select>
                )}
              </Field>
              <Field id={`${at}-heat`} label="Heat">
                {(props) => (
                  <select
                    {...props}
                    className={selectClass}
                    value={step.heat}
                    onChange={(event) => onChange({ ...step, heat: event.target.value as Heat | "" })}
                  >
                    <option value="">None</option>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                )}
              </Field>
            </div>

            <Field id={`${at}-cue`} label="What done looks like" hint="Optional. Shown while cooking, for example “golden at the edges”.">
              {(props) => (
                <input
                  {...props}
                  className={inputClass}
                  value={step.cue}
                  onChange={(event) => onChange({ ...step, cue: event.target.value })}
                />
              )}
            </Field>
          </div>
        </details>
      </div>
    </Panel>
  );
}
