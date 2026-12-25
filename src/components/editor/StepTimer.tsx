import { blankTimer, type StepForm, type TimerForm } from "@/lib/recipes/form";
import { Field } from "./Field";
import { checkbox, inputClass } from "./ui";

export function StepTimer({
  index,
  step,
  error,
  onChange,
}: {
  index: number;
  step: StepForm;
  error?: string;
  onChange: (next: StepForm) => void;
}) {
  const at = `step-${index}-timer-0`;
  const timer = step.timers[0];
  const edit = (change: Partial<TimerForm>) => onChange({ ...step, timers: [{ ...timer, ...change }, ...step.timers.slice(1)] });
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">Timer</legend>
      <label htmlFor={`${at}-on`} className="flex min-h-11 items-center gap-3 text-base font-medium">
        <input
          id={`${at}-on`}
          type="checkbox"
          checked={Boolean(timer)}
          onChange={(event) => onChange({ ...step, timers: event.target.checked ? [blankTimer()] : [] })}
          className={checkbox}
        />
        This step has a timer
      </label>
      {timer && (
        <div className="mt-2 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Field id={`${at}-minutes`} label="Minutes" error={error}>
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
          <Field id={`${at}-seconds`} label="Seconds">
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
          <Field id={`${at}-mode`} label="While it runs" className="col-span-2">
            {(props) => (
              <select
                {...props}
                className={inputClass}
                value={timer.mode}
                onChange={(event) => edit({ mode: event.target.value as TimerForm["mode"] })}
              >
                <option value="stay">Stay on this step</option>
                <option value="background">Run in the background</option>
              </select>
            )}
          </Field>
          <Field id={`${at}-label`} label="Timer label" className="col-span-2 sm:col-span-4">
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
      )}
    </fieldset>
  );
}
