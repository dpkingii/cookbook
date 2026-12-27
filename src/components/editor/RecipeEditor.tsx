"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { formatMinutes } from "@/components/stats/format";
import { pageTitle, quietButton } from "@/components/ui/styles";
import { saveRecipe } from "@/lib/recipes/actions";
import { clearDraft, writeDraft } from "@/lib/recipes/draft-store";
import { removeIngredient } from "@/lib/recipes/edit";
import {
  blankIngredient,
  blankStep,
  draftToForm,
  emptyForm,
  formToInput,
  formToRecipe,
  isBlankIngredient,
  isBlankStep,
  type EditableRecipe,
  type FormState,
} from "@/lib/recipes/form";
import { validateForm } from "@/lib/recipes/validate";
import { ConfirmDialog } from "./ConfirmDialog";
import { DetailsFields, TitleField } from "./DetailsSection";
import { IngredientPanel } from "./IngredientPanel";
import { ingredientRow, IngredientsSection } from "./IngredientsSection";
import { LoginPrompt } from "./LoginPrompt";
import { Panel, PANEL_TITLE } from "./Panel";
import { StepPanel } from "./StepPanel";
import { stepRow, StepsSection } from "./StepsSection";
import { errorClass, primaryButton, sectionTitle, smallButton } from "./ui";
import { useLeaveGuard } from "./useLeaveGuard";

type Open = { kind: "details" } | { kind: "ingredient" | "step"; key: string };

const NOTHING_TYPED = JSON.stringify(emptyForm());

function summaryOf(form: FormState) {
  const minutes = (text: string) => Number(text) || 0;
  return [
    form.servings.trim() && `Serves ${form.servings.trim()}`,
    minutes(form.prepMinutes) > 0 && `${formatMinutes(minutes(form.prepMinutes))} prep`,
    minutes(form.cookMinutes) > 0 && `${formatMinutes(minutes(form.cookMinutes))} cook`,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function RecipeEditor({
  initial,
  restored,
  recipeId,
  warnings: initialWarnings = [],
  onStartOver,
}: {
  initial?: EditableRecipe;
  /** A new recipe left unfinished on this device. */
  restored?: FormState;
  recipeId?: string;
  warnings?: string[];
  onStartOver?: () => void;
}) {
  const isNew = recipeId === undefined;
  const [start] = useState<FormState>(() => restored ?? (initial ? draftToForm(initial) : emptyForm()));
  const [baseline] = useState(() => (isNew ? NOTHING_TYPED : JSON.stringify(start)));
  const [titleOnPage] = useState(() => !start.title.trim());
  const [form, setForm] = useState<FormState>(start);
  const [open, setOpen] = useState<Open | null>(null);
  const [warnings, setWarnings] = useState(initialWarnings);
  const [attempted, setAttempted] = useState(false);
  const [failure, setFailure] = useState<{ error: string; needsLogin?: boolean } | null>(null);
  const [saving, startSaving] = useTransition();
  const pendingFocus = useRef<string | null>(null);

  const dirty = JSON.stringify(form) !== baseline;
  const guard = useLeaveGuard(dirty && !saving, open && close);

  const issues = useMemo(() => validateForm(form), [form]);
  const shown = attempted ? issues : [];
  const error = (field: string) => shown.find((issue) => issue.field === field)?.message;
  const firstError = (prefix: string) => shown.find((issue) => issue.field.startsWith(prefix))?.message;

  const deferred = useDeferredValue(form);
  // A step or ingredient that was only just added or removed has to be in the list and the panel at once.
  const behind = deferred.steps.length !== form.steps.length || deferred.ingredients.length !== form.ingredients.length;
  const drawnForm = behind || deferred.steps.some((step, i) => step.key !== form.steps[i].key) ? form : deferred;
  const recipe = useMemo(() => formToRecipe(drawnForm), [drawnForm]);

  useEffect(() => {
    const id = pendingFocus.current;
    if (!id) return;
    pendingFocus.current = null;
    document.getElementById(id)?.focus();
  });

  useEffect(() => {
    if (isNew && dirty) writeDraft({ form, warnings });
  }, [isNew, dirty, form, warnings]);

  const focusAfter = (id: string) => (pendingFocus.current = id);
  const patch = (changes: Partial<FormState>) => setForm((f) => ({ ...f, ...changes }));

  /** Rows that were opened and left empty were never wanted. */
  const withoutBlanks = (f: FormState): FormState =>
    f.steps.some(isBlankStep) || f.ingredients.some(isBlankIngredient)
      ? { ...f, steps: f.steps.filter((s) => !isBlankStep(s)), ingredients: f.ingredients.filter((ing) => !isBlankIngredient(ing)) }
      : f;

  function show(next: Open, focus = PANEL_TITLE) {
    focusAfter(focus);
    setOpen(next);
  }

  function close() {
    if (!open) return;
    const kept = withoutBlanks(form);
    if (open.kind === "details") focusAfter("open-details");
    else if (open.kind === "step") focusAfter(kept.steps.some((s) => s.key === open.key) ? stepRow(open.key) : "add-step");
    else focusAfter(kept.ingredients.some((ing) => ing.id === open.key) ? ingredientRow(open.key) : "add-ingredient");
    setForm(kept);
    setOpen(null);
  }

  function addStep() {
    const step = blankStep();
    setForm((f) => ({ ...f, steps: [...f.steps, step] }));
    show({ kind: "step", key: step.key }, `step-${form.steps.length}-text`);
  }

  function addIngredient() {
    const row = blankIngredient();
    const kept = withoutBlanks(form);
    setForm({ ...kept, ingredients: [...kept.ingredients, row] });
    show({ kind: "ingredient", key: row.id }, `ingredient-${kept.ingredients.length}-name`);
  }

  /** Opens the part of the recipe a problem is in, with the focus on its field. */
  function goTo(field: string) {
    const [kind, index] = field.split("-");
    if (kind === "step") show({ kind, key: form.steps[Number(index)].key }, field);
    else if (kind === "ingredient") show({ kind, key: form.ingredients[Number(index)].id }, field);
    else if (field === "add-step" || (field === "title" && titleOnPage)) document.getElementById(field)?.focus();
    else show({ kind: "details" }, field);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setAttempted(true);
    setFailure(null);
    if (issues.length) return goTo(issues[0].field);
    guard.setBypass(true);
    startSaving(async () => {
      let failed: typeof failure;
      try {
        failed = await saveRecipe(formToInput(form), recipeId);
      } catch (thrown) {
        // A finished save arrives as a redirect to the recipe. Until then the draft stays on the device.
        try {
          unstable_rethrow(thrown);
        } catch (redirect) {
          if (isNew) clearDraft();
          throw redirect;
        }
        failed = { error: "The recipe could not be saved. Check your connection and try again." };
      }
      guard.setBypass(false);
      setFailure(failed);
    });
  }

  const discard = () => isNew && clearDraft();
  const stepIndex = open?.kind === "step" ? form.steps.findIndex((s) => s.key === open.key) : -1;
  const ingredientIndex = open?.kind === "ingredient" ? form.ingredients.findIndex((ing) => ing.id === open.key) : -1;

  return (
    <form noValidate onSubmit={submit} aria-label={isNew ? "New recipe" : "Edit recipe"}>
      <h1 className={`${pageTitle} break-words`}>{(!titleOnPage && form.title.trim()) || (isNew ? "New recipe" : "Edit recipe")}</h1>
      {titleOnPage && (
        <div className="mt-4 max-w-xl">
          <TitleField form={form} onChange={patch} error={error} />
        </div>
      )}
      <button
        id="open-details"
        type="button"
        onClick={() => show({ kind: "details" })}
        className="mt-3 flex min-h-13 w-full items-center gap-4 border-y border-[var(--rule)] py-2 text-left text-base hover:bg-[var(--wash)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
      >
        <span className="flex-1">{summaryOf(form) || "Servings, times and description"}</span>
        <span className="font-semibold">
          Edit<span className="sr-only"> details</span>
        </span>
      </button>
      {["title", "servings", "prepMinutes", "cookMinutes"].map(
        (field) => error(field) && !(field === "title" && titleOnPage) && <p key={field} className={`mt-1 ${errorClass}`}>{error(field)}</p>,
      )}

      {warnings.length > 0 && (
        <section aria-labelledby="warnings-heading" className="tile mt-5 p-4">
          <div className="flex items-center gap-3">
            <h2 id="warnings-heading" className={`${sectionTitle} flex-1`}>
              We weren&rsquo;t sure about these
            </h2>
            <button type="button" onClick={() => setWarnings([])} aria-label="Dismiss these notes" className={smallButton}>
              Dismiss
            </button>
          </div>
          <ul className="mt-1 list-disc pl-5 text-base">
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-12">
        <StepsSection
          form={form}
          recipe={recipe}
          setForm={setForm}
          focusAfter={focusAfter}
          firstError={firstError}
          error={error}
          onOpen={(key) => show({ kind: "step", key })}
          onAdd={addStep}
        />
        <IngredientsSection
          form={form}
          setForm={setForm}
          focusAfter={focusAfter}
          firstError={firstError}
          onOpen={(key) => show({ kind: "ingredient", key })}
          onAdd={addIngredient}
        />
      </div>

      {open?.kind === "details" && (
        <Panel
          title="Recipe details"
          onClose={close}
          footer={
            <button type="button" className={`${primaryButton} flex-1`} onClick={close}>
              Done
            </button>
          }
        >
          <DetailsFields form={form} onChange={patch} error={error} withTitle={!titleOnPage} />
        </Panel>
      )}
      {stepIndex >= 0 && (
        <StepPanel
          key={form.steps[stepIndex].key}
          form={form}
          recipe={recipe}
          index={stepIndex}
          step={form.steps[stepIndex]}
          error={error}
          setForm={setForm}
          focusAfter={focusAfter}
          onGo={(to) => show({ kind: "step", key: form.steps[to].key })}
          onRemove={() => {
            focusAfter("add-step");
            setForm((f) => ({ ...f, steps: f.steps.filter((_, i) => i !== stepIndex) }));
            setOpen(null);
          }}
          onClose={close}
        />
      )}
      {ingredientIndex >= 0 && (
        <IngredientPanel
          key={form.ingredients[ingredientIndex].id}
          index={ingredientIndex}
          ingredient={form.ingredients[ingredientIndex]}
          error={error}
          onChange={(next) => setForm((f) => ({ ...f, ingredients: f.ingredients.map((row) => (row.id === next.id ? next : row)) }))}
          onAddAnother={addIngredient}
          onRemove={() => {
            focusAfter("add-ingredient");
            setForm((f) => removeIngredient(f, form.ingredients[ingredientIndex].id));
            setOpen(null);
          }}
          onClose={close}
        />
      )}

      {/* The negative margin takes back the room AppShell leaves for the bottom bar, so nothing shows under this one. */}
      <div
        data-action-bar
        className="sticky bottom-0 z-20 -mx-5 -mb-28 mt-8 border-t border-[var(--rule)] bg-white px-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:-mx-6 sm:px-6 lg:-mx-12 lg:-mb-16 lg:px-12"
      >
        <div aria-live="polite" className="empty:hidden">
          {shown.length > 0 && (
            <p className={`mb-2 ${errorClass}`}>
              {shown.length === 1 ? "1 thing to fix before saving:" : `${shown.length} things to fix before saving:`} {shown[0].message}.
            </p>
          )}
          {failure && !failure.needsLogin && (
            <p role="alert" className={`mb-2 ${errorClass}`}>
              {failure.error}
            </p>
          )}
        </div>
        {failure?.needsLogin && (
          <div className="mb-3">
            <LoginPrompt message={failure.error} />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-1">
          <button type="submit" disabled={saving} className={primaryButton}>
            {saving ? "Saving…" : "Save recipe"}
          </button>
          {onStartOver && (
            <button type="button" className={quietButton} onClick={() => guard.ask(onStartOver)}>
              Start over
            </button>
          )}
          <Link href={recipeId ? `/recipes/${recipeId}` : "/my"} className={quietButton}>
            Cancel
          </Link>
          {dirty && <span className={`label ml-auto ${onStartOver ? "max-sm:sr-only" : ""}`}>Unsaved changes</span>}
        </div>
      </div>

      <ConfirmDialog
        open={guard.open}
        title="Leave without saving?"
        confirmLabel="Leave without saving"
        cancelLabel="Keep editing"
        onConfirm={() => {
          discard();
          guard.leave();
        }}
        onCancel={guard.stay}
      >
        Your changes to this recipe have not been saved.
      </ConfirmDialog>
    </form>
  );
}
