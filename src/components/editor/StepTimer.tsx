import { useState } from "react";
import { Plus } from "lucide-react";
import { formatDuration } from "@/components/cook/format";
import { addStepTimer, removeStepTimer, updateStepTimer } from "@/lib/recipes/edit";
import { MAX_TIMER_SECONDS } from "@/lib/recipe/types";
import { blankTimer, timerSecondsOf, type FormState, type StepForm, type TimerForm } from "@/lib/recipes/form";
import { Field } from "./Field";
import { checkbox, chip, hintClass, iconChip, inputClass, labelClass, smallButton } from "./ui";

export function StepTimer({
  index,
  step,
  error,
  setForm,
  focusAfter,
}: {
  index: number;
  step: StepForm;
  error: (field: string) => string | undefined;
  setForm: (update: (form: FormState) => FormState) => void;
  focusAfter: (id: string) => void;
}) {
  const addId = `step-${index}-add-timer`;
  const [open, setOpen] = useState<string | null>(null);
  const failing = (n: number) => Boolean(error(`step-${index}-timer-${n}-minutes`) || error(`step-${index}-timer-${n}-label`));
  return (
    <fieldset className="min-w-0">
      <legend className={labelClass}>Timer</legend>
      <div className="mt-1 flex flex-wrap gap-2">
        {step.timers.map((timer, n) => {
          const seconds = timerSecondsOf(timer);
          return (
            <button
              key={timer.key}
              type="button"
              aria-expanded={open === timer.key || failing(n)}
              onClick={() => setOpen(open === timer.key ? null : timer.key)}
              className={chip}
            >
              {[timer.label.trim() || "Timer", seconds > 0 && formatDuration(seconds)].filter(Boolean).join(" · ")}
            </button>
          );
        })}
        <button
          id={addId}
          type="button"
          className={iconChip}
          aria-label={`Add a timer to step ${index + 1}`}
          onClick={() => {
            const timer = blankTimer();
            focusAfter(`step-${index}-timer-${step.timers.length}-minutes`);
            setForm((f) => addStepTimer(f, step.key, timer));
            setOpen(timer.key);
          }}
        >
          <Plus aria-hidden size={20} strokeWidth={1.75} />
        </button>
      </div>
      {step.timers.length > 0 && (
        <ul>
          {step.timers.map((timer, n) => {
            const at = `step-${index}-timer-${n}`;
            const which = <span className="sr-only">, timer {n + 1}</span>;
            if (open !== timer.key && !failing(n)) return null;
            const edit = (patch: Partial<TimerForm>) => setForm((f) => updateStepTimer(f, step.key, timer.key, patch));
            return (
              <li key={timer.key} className="border-b border-[var(--rule)] py-3">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Field id={`${at}-minutes`} label={<>Minutes{which}</>} error={error(`${at}-minutes`)}>
                    {(props) => (
                      <input
                        {...props}
                        inputMode="numeric"
                        placeholder="0"
                        className={inputClass}
                        value={timer.minutes}
                        onChange={(event) => edit({ minutes: event.target.value })}
                      />
                    )}
                  </Field>
                  <Field id={`${at}-seconds`} label={<>Seconds{which}</>}>
                    {(props) => (
                      <input
                        {...props}
                        inputMode="numeric"
                        placeholder="0"
                        className={inputClass}
                        value={timer.seconds}
                        onChange={(event) => edit({ seconds: event.target.value })}
                      />
                    )}
                  </Field>
                  <Field id={`${at}-label`} label={<>Name{which}</>} error={error(`${at}-label`)} className="col-span-2">
                    {(props) => (
                      <input
                        {...props}
                        placeholder="Noodles"
                        className={inputClass}
                        value={timer.label}
                        onChange={(event) => edit({ label: event.target.value })}
                      />
                    )}
                  </Field>
                </div>
                {timerSecondsOf(timer) > MAX_TIMER_SECONDS && !error(`${at}-minutes`) && (
                  <p className={`${hintClass} mt-1`}>A timer can run for 24 hours at most, so this one is left out when you cook.</p>
                )}
                <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                  <label htmlFor={`${at}-mode`} className="flex min-h-11 items-center gap-3 text-base">
                    <input
                      id={`${at}-mode`}
                      type="checkbox"
                      checked={timer.mode === "background"}
                      onChange={(event) => edit({ mode: event.target.checked ? "background" : "stay" })}
                      className={checkbox}
                    />
                    <span>
                      You can move on while it runs{which}
                    </span>
                  </label>
                  <button
                    type="button"
                    className={`${smallButton} -mr-2.5 ml-auto`}
                    aria-label={`Remove timer ${n + 1} of step ${index + 1}`}
                    onClick={() => {
                      focusAfter(addId);
                      setForm((f) => removeStepTimer(f, step.key, timer.key));
                    }}
                  >
                    Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </fieldset>
  );
}
